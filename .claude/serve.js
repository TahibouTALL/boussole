// Petit serveur statique d'aperçu : reconstruit index.html et sw.js à chaque ouverture de la page
// (même enveloppe que l'hébergement statique), et sert le manifeste, les icônes et le service worker.
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const { buildStatic } = require(path.join(root, 'build.js'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/' || url === '/index.html') {
    buildStatic({ body: fs.readFileSync(path.join(root, 'boussole.html'), 'utf8'), swTemplate: fs.readFileSync(path.join(root, 'pwa', 'sw.js'), 'utf8') }, root);
    url = '/index.html';
  }
  const file = path.normalize(path.join(root, url));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  res.end(fs.readFileSync(file));
}).listen(5173, () => console.log('serving on 5173'));
