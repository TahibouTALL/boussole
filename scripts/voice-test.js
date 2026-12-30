// Test de la voix : fausse reconnaissance vocale et fausse synthèse, vérifie dictée -> message -> réponse lue.
// Usage : node scripts/voice-test.js [url]
// Sert l'aperçu local lui-même si aucune URL n'est donnée.
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const OUT = os.tmpdir();
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9344;


let server = null, URL_ = process.argv[2];
async function startServer() {
  if (URL_) return;
  const root = path.join(__dirname, '..');
  const { buildStatic } = require(path.join(root, 'build.js'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'boussole-site-'));
  buildStatic({ body: fs.readFileSync(path.join(root, 'boussole.html'), 'utf8'), swTemplate: fs.readFileSync(path.join(root, 'pwa', 'sw.js'), 'utf8') }, tmp);
  for (const f of ['manifest.webmanifest']) fs.copyFileSync(path.join(root, f), path.join(tmp, f));
  fs.cpSync(path.join(root, 'icons'), path.join(tmp, 'icons'), { recursive: true });
  const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
  server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(tmp, u === '/' ? 'index.html' : u);
    if (!f.startsWith(tmp) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  URL_ = `http://127.0.0.1:${server.address().port}/`;
}

const FAKE = `window.__spoken = [];
class FakeSR { start() { this.onstart && this.onstart(); setTimeout(() => { this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: "j\u2019ai cours demain à 14h" }], { isFinal: true })] }); setTimeout(() => this.onend && this.onend(), 50); }, 150); } stop() { this.onend && this.onend(); } }
window.webkitSpeechRecognition = FakeSR; window.SpeechRecognition = FakeSR;
window.SpeechSynthesisUtterance = function (t) { this.text = t; };
Object.defineProperty(window, "speechSynthesis", { value: { speak(u) { window.__spoken.push(u.text); }, cancel() {}, getVoices() { return []; } }, configurable: true });`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SEED = `(async () => {
  const out = [];
  const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const list = [
    { type: 'add_project', name: 'Mémoire de licence', description: 'Rédaction et soutenance', deadline: d(40) },
    { type: 'add_project', name: 'Projet web : Boussole', description: 'Application d’organisation', deadline: d(14) },
    { type: 'add_project', name: 'Préparer le semestre', description: 'Inscriptions et lectures', deadline: d(20) },
    { type: 'add_milestone', project: 'Mémoire de licence', title: 'Choisir le sujet' },
    { type: 'add_milestone', project: 'Mémoire de licence', title: 'Plan détaillé' },
    { type: 'add_milestone', project: 'Mémoire de licence', title: 'Rédiger l’introduction' },
    { type: 'add_milestone', project: 'Mémoire de licence', title: 'Relecture avec la directrice' },
    { type: 'set_progress', project: 'Projet web : Boussole', progress: 72 },
    { type: 'set_progress', project: 'Préparer le semestre', progress: 35 },
    { type: 'add_event', title: 'Cours de maths', date: d(0), start: '09:00', end: '11:00', category: 'cours', location: 'Salle B12', repeat: 'weekly' },
    { type: 'add_event', title: 'Déjeuner avec Awa', date: d(0), start: '12:30', end: '13:30', category: 'perso', location: '' },
    { type: 'add_event', title: 'Réunion de groupe', date: d(0), start: '15:00', end: '16:30', category: 'travail', location: 'Bibliothèque' },
    { type: 'add_event', title: 'Sport : course', date: d(1), start: '07:30', end: '08:30', category: 'sport', location: '' },
    { type: 'add_event', title: 'Cours d’anglais', date: d(1), start: '14:00', end: '16:00', category: 'cours', location: 'Amphi 3' },
    { type: 'add_event', title: 'Rendez-vous dentiste', date: d(2), start: '10:00', end: '11:00', category: 'rdv', location: '' },
    { type: 'add_event', title: 'Atelier projet', date: d(3), start: '13:00', end: '17:00', category: 'travail', location: '' },
    { type: 'add_task', title: 'Rendre le rapport de physique', due: d(1), priority: 'haute', project: null },
    { type: 'add_task', title: 'Réviser le chapitre 4', due: d(2), priority: 'moyenne', project: 'Préparer le semestre' },
    { type: 'add_task', title: 'Envoyer le plan à la directrice', due: d(0), priority: 'haute', project: 'Mémoire de licence' },
    { type: 'add_task', title: 'Acheter un cahier', due: null, priority: 'basse', project: null },
    { type: 'add_task', title: 'Corriger le menu mobile', due: d(4), priority: 'moyenne', project: 'Projet web : Boussole' },
    { type: 'add_note', text: 'Idée : demander une extension pour le dossier de bourse.' }
  ];
  for (const a of list) { try { const r = await applyActions([a]); const miss = r.filter(m => m.kind === 'miss'); if (miss.length) out.push(a.type + ' ' + (a.title || a.name || a.project) + ' -> ' + miss.map(m => m.text).join(' ')); } catch (e) { out.push(a.type + ' ' + (a.title || a.name) + ' !! ' + e.message); } }
  return { problems: out, events: state.events.length, tasks: state.tasks.length, projects: state.projects.length };
})()`;

async function main() {
  await startServer();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'boussole-shot-'));
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' });
  try {
    let ver; for (let i = 0; i < 40; i++) { try { ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch (e) { await sleep(250); } }
    if (!ver) throw new Error('Chrome ne répond pas');
    const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const pend = new Map(); const events = [];
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(JSON.stringify(d.error))) : p.res(d.result); } else if (d.method) events.push(d); };
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const S = (m, p) => send(m, p, sessionId);
    await S('Page.enable'); await S('Runtime.enable');
    const js = async e => { const r = await S('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails)); return r.result.value; };
    const waitLoad = async () => { const s = events.length; for (let i = 0; i < 80; i++) { if (events.slice(s).some(e => e.method === 'Page.loadEventFired')) return; await sleep(100); } };
    await S('Page.addScriptToEvaluateOnNewDocument', { source: FAKE });
    await S('Page.navigate', { url: URL_ }); await waitLoad(); await sleep(1500);
    
    const out = {};
    out.micPresent = await js('!!document.querySelector("#micBtn")');
    out.voixPresent = await js('!!document.querySelector("#voiceBtn")');
    await js('document.querySelector("#micBtn").click()'); await sleep(900);
    out.dicteEnvoye = await js('state.chat.some(m => m.role === "user" && /cours demain/.test(m.text))');
    out.evenementAjoute = await js('state.events.some(e => /cours/i.test(e.title))');
    out.reponseLue = await js('window.__spoken.length > 0 ? window.__spoken[0] : ""');
    await js('window.__spoken.length = 0; document.querySelector("#voiceBtn").click()');
    out.toggleActif = await js('document.querySelector("#voiceBtn").getAttribute("aria-pressed")');
    await js('handleChat("note : acheter des piles")'); await sleep(900);
    out.lectureToujours = await js('window.__spoken.length > 0');
    console.log(JSON.stringify(out, null, 1));
    const bad = Object.entries(out).filter(([k, v]) => !v || v === 'false');
    if (bad.length) { console.error('ECHEC', bad.map(x => x[0]).join(', ')); process.exitCode = 1; }
    ws.close();
  } finally { try { chrome.kill(); } catch (e) {} if (server) server.close(); setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} process.exit(); }, 400); }
}
main().catch(e => { console.error('ECHEC', e); process.exitCode = 1; });
