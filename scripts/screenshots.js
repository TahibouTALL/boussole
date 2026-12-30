// Prend des captures de Boussole avec des données d'exemple (Chrome headless + protocole DevTools).
// Usage : node scripts/screenshots.js <dossier-de-sortie> [url]
// Sert l'aperçu local lui-même si aucune URL n'est donnée.
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const OUT = path.resolve(process.argv[2] || 'captures');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9344;
fs.mkdirSync(OUT, { recursive: true });

let server = null, URL_ = process.argv[3];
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
    await S('Page.navigate', { url: URL_ }); await waitLoad(); await sleep(1500);
    if (!process.env.VIDE) { console.log('seed', JSON.stringify(await js(SEED))); await sleep(500); }

    const shots = process.env.VIDE ? [
      { name: 'v1-accueil-vide', w: 1440, h: 900, mobile: false, scheme: 'light', view: 'home' },
      { name: 'v2-taches-vide', w: 1440, h: 900, mobile: false, scheme: 'light', view: 'tasks' },
      { name: 'v3-projets-vide', w: 1440, h: 900, mobile: false, scheme: 'light', view: 'projects' },
      { name: 'v4-notes-vide', w: 1440, h: 900, mobile: false, scheme: 'light', view: 'notes' },
      { name: 'v5-accueil-vide-mobile', w: 390, h: 844, mobile: true, scheme: 'dark', view: 'home' }
    ] : [
      { name: '01-accueil-bureau-clair', w: 1440, h: 900, mobile: false, scheme: 'light', view: 'home' },
      { name: '02-planning-bureau-clair', w: 1440, h: 900, mobile: false, scheme: 'light', view: 'planning' },
      { name: '03-taches-bureau-sombre', w: 1440, h: 900, mobile: false, scheme: 'dark', view: 'tasks' },
      { name: '04-projets-bureau-clair', w: 1440, h: 900, mobile: false, scheme: 'light', view: 'projects' },
      { name: '05-projet-detail-bureau-clair', w: 1440, h: 900, mobile: false, scheme: 'light', view: 'project' },
      { name: '06-accueil-mobile-clair', w: 390, h: 844, mobile: true, scheme: 'light', view: 'home' },
      { name: '07-planning-mobile-sombre', w: 390, h: 844, mobile: true, scheme: 'dark', view: 'planning' },
      { name: '08-chat-mobile-clair', w: 390, h: 844, mobile: true, scheme: 'light', view: 'home', chat: true },
      { name: '09-planning-assistant-reduit', w: 1440, h: 900, mobile: false, scheme: 'light', view: 'planning', collapsed: true }
    ];
    for (const s of shots) {
      await S('Emulation.setDeviceMetricsOverride', { width: s.w, height: s.h, deviceScaleFactor: 1, mobile: s.mobile });
      await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: s.scheme }] });
      await js(`(() => { state.view = '${s.view}'; if ('${s.view}' === 'project') state.projectId = state.projects[0].id; state.chatOpen = ${!!s.chat}; if ('${s.view}' === 'planning') { state.weekStart = startOfWeek(today()); state.selectedDay = todayISO(); } if (${!!s.chat}) { if (!state.chat.length) { pushMsg('user', "j'ai cours de maths demain à 14h"); pushMsg('bot', 'Cours de maths ajouté demain de 14:00 à 16:00.'); } } setChatCollapsed(${!!s.collapsed}); render(); const m = document.querySelector('#main'); if (m) m.scrollTop = 0; })()`);
      await sleep(700);
      const { data } = await S('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(OUT, s.name + '.png'), Buffer.from(data, 'base64'));
      console.log('capture', s.name);
    }
    ws.close();
  } finally { try { chrome.kill(); } catch (e) {} if (server) server.close(); setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} process.exit(); }, 400); }
}
main().catch(e => { console.error('ECHEC', e); process.exitCode = 1; });
