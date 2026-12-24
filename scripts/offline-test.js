// Test de bout en bout du mode hors ligne dans un vrai Chrome (protocole DevTools).
// Usage : node scripts/offline-test.js <url>   (ex. http://localhost:5173/ après `node .claude/serve.js`)
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL_ = process.argv[2] || 'http://localhost:5173/';
const PORT = 9355;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'boussole-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  let ver; for (let i = 0; i < 40; i++) { try { ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch (e) { await sleep(250); } }
  if (!ver) throw new Error('Chrome ne répond pas');
  const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map(); const events = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(JSON.stringify(d.error))) : p.res(d.result); } else if (d.method) events.push(d); };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  await S('Page.enable'); await S('Network.enable'); await S('Runtime.enable');
  const js = async e => { const r = await S('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails)); return r.result.value; };
  const waitLoad = async () => { const s = events.length; for (let i = 0; i < 80; i++) { if (events.slice(s).some(e => e.method === 'Page.loadEventFired' && e.sessionId === sessionId)) return; await sleep(100); } };
  const errors = []; ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); });
  const r = {};
  await S('Page.navigate', { url: URL_ }); await waitLoad(); await sleep(3500);
  r.premiereVisite = await js(`(async () => { const reg = await navigator.serviceWorker.getRegistration(); const keys = await caches.keys(); const c = keys[0] ? await caches.open(keys[0]) : null; return { sw: !!(reg && reg.active), fichiersEnCache: c ? (await c.keys()).length : 0 }; })()`);
  await S('Page.reload'); await waitLoad(); await sleep(1500);
  r.deuxiemeVisite = await js(`({ controlee: !!navigator.serviceWorker.controller })`);
  await S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await sleep(500);
  r.coupure = await js(`({ pastilleVisible: document.querySelector('#offlinePill')?.hidden === false, statutChat: document.querySelector('#chatStatus')?.textContent })`);
  await S('Page.reload'); await waitLoad(); await sleep(2500);
  r.rechargementHorsLigne = await js(`({ appAffichee: !!document.querySelector('#rail') && !!document.querySelector('#chatStatus'), pastilleVisible: document.querySelector('#offlinePill')?.hidden === false })`);
  r.chatHorsLigne = await js(`(async () => { await handleChat("j'ai cours de maths demain à 14h"); const bots = state.chat.filter(m => m.role === 'bot'); const ev = state.events[state.events.length - 1]; return { reponse: bots[bots.length - 1]?.text, evenement: ev && { titre: ev.title, debut: ev.start } }; })()`);
  r.interface = await js(`(() => { renderChips(); const avant = document.querySelectorAll('#chatChips button').length; document.querySelector('[data-act="more-chips"]')?.click(); const apres = document.querySelectorAll('#chatChips button').length; setChatCollapsed(true); const reduit = document.querySelector('#app').classList.contains('chat-collapsed') && localStorage.getItem('boussole:chatCollapsed') === '1'; setChatCollapsed(false); state.view = 'home'; render(); return { puces: [avant, apres], assistantReductible: reduit, aSuivre: !!document.querySelector('#nextUp .nextup'), ariaCurrent: document.querySelectorAll('[aria-current="page"]').length }; })()`);
  await S('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await sleep(800);
  r.stockagePlein = await js(`(() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('plein', 'QuotaExceededError'); }; store.saveLocal('notes'); const bannière = document.querySelector('#storageBanner').hidden === false; Storage.prototype.setItem = orig; store.saveLocal('notes'); return { banniereAffichee: bannière, banniereRetireeApres: document.querySelector('#storageBanner').hidden === true }; })()`);
  r.retourEnLigne = await js(`({ pastilleVisible: document.querySelector('#offlinePill')?.hidden === false })`);
  r.erreursJS = errors;
  console.log(JSON.stringify(r, null, 1));
}
main().catch(e => { console.error('ECHEC', e); process.exitCode = 1; }).finally(() => { try { chrome.kill(); } catch (e) {} setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} process.exit(); }, 500); });
