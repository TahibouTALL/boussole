// Tiny static server for previewing boussole.html wrapped in the same skeleton the artifact host uses.
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const skeleton = body => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style></head><body>${body}</body></html>`;
http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/' || url === '/index.html') {
    const body = fs.readFileSync(path.join(root, 'boussole.html'), 'utf8');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(skeleton(body));
  }
  res.writeHead(404); res.end('not found');
}).listen(5173, () => console.log('serving on 5173'));
