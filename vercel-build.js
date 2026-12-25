// Commande de build Vercel : produit le dossier public/ (page, service worker, manifeste, icônes).
// Utilise les fichiers du dépôt s'ils sont présents, sinon les télécharge depuis GitHub
// (déploiement léger sans les sources).
const fs = require('fs');
const path = require('path');
const { buildStatic } = require('./build.js');

const RAW = 'https://raw.githubusercontent.com/TahibouTALL/boussole/main/';
const STATIC = ['manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/og-image.png'];

async function getFile(rel) {
  const local = path.join(__dirname, rel);
  if (fs.existsSync(local)) return fs.readFileSync(local);
  const r = await fetch(RAW + rel, { cache: 'no-store' });
  if (!r.ok) throw new Error('Téléchargement impossible : ' + rel + ' (HTTP ' + r.status + ')');
  console.log('Téléchargé depuis GitHub : ' + rel);
  return Buffer.from(await r.arrayBuffer());
}

(async () => {
  const out = path.join(__dirname, 'public');
  const body = (await getFile('boussole.html')).toString('utf8');
  const swTemplate = (await getFile('pwa/sw.js')).toString('utf8');
  const { version } = buildStatic({ body, swTemplate }, out);
  for (const rel of STATIC) {
    const dest = path.join(out, rel); fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, await getFile(rel));
  }
  console.log('public/ généré, version ' + version);
})().catch(e => { console.error(e); process.exit(1); });
