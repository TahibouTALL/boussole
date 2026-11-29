// Commande de build Vercel : produit public/index.html.
// Utilise boussole.html s'il est présent (déploiement depuis le dépôt), sinon télécharge
// la dernière version publiée sur GitHub (déploiement léger sans les sources).
const fs = require('fs');
const { wrap } = require('./build.js');

const SOURCE_URL = 'https://raw.githubusercontent.com/TahibouTALL/boussole/main/boussole.html';

(async () => {
  let body;
  if (fs.existsSync('boussole.html')) {
    body = fs.readFileSync('boussole.html', 'utf8');
    console.log('Source locale : boussole.html');
  } else {
    const r = await fetch(SOURCE_URL, { cache: 'no-store' });
    if (!r.ok) throw new Error('Téléchargement de la source impossible : HTTP ' + r.status);
    body = await r.text();
    console.log('Source téléchargée depuis GitHub (' + body.length + ' octets)');
  }
  fs.mkdirSync('public', { recursive: true });
  fs.writeFileSync('public/index.html', wrap(body));
  console.log('public/index.html généré');
})().catch(e => { console.error(e); process.exit(1); });
