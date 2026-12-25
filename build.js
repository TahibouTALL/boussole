// Génère les fichiers de l'hébergement statique à partir de la source boussole.html
// (publiée telle quelle comme artefact Claude) :
//   index.html  — la page enveloppée dans un document complet
//   sw.js       — le service worker (mode hors ligne), versionné d'après le contenu de la page
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function wrap(body) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0E7C73">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Boussole">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:title" content="Boussole : ton organisation, tout simplement">
<meta property="og:description" content="Tâches, planning, projets et un assistant qui comprend le français.">
<meta property="og:image" content="https://boussole-henna-delta.vercel.app/icons/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style>
</head>
<body>
${body}
</body>
</html>
`;
}

function versionOf(...parts) {
  const h = crypto.createHash('sha1'); for (const p of parts) h.update(p); return h.digest('hex').slice(0, 12);
}

function serviceWorker(template, version) { return template.replace('__VERSION__', version); }

// Produit index.html et sw.js dans outDir à partir des sources (chaînes).
function buildStatic({ body, swTemplate }, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const html = wrap(body);
  const version = versionOf(html, swTemplate);
  fs.writeFileSync(path.join(outDir, 'index.html'), html);
  fs.writeFileSync(path.join(outDir, 'sw.js'), serviceWorker(swTemplate, version));
  return { html, version };
}

if (require.main === module) {
  const root = __dirname;
  const { html, version } = buildStatic({ body: fs.readFileSync(path.join(root, 'boussole.html'), 'utf8'), swTemplate: fs.readFileSync(path.join(root, 'pwa', 'sw.js'), 'utf8') }, root);
  console.log('index.html généré (' + html.length + ' octets), sw.js version ' + version);
}

module.exports = { wrap, versionOf, serviceWorker, buildStatic };
