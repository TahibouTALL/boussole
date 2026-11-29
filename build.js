// Génère index.html (page autonome pour l'hébergement statique) à partir de boussole.html (source publiée comme artefact Claude).
const fs = require('fs');

function wrap(body) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style>
</head>
<body>
${body}
</body>
</html>
`;
}

if (require.main === module) {
  const html = wrap(fs.readFileSync('boussole.html', 'utf8'));
  fs.writeFileSync('index.html', html);
  console.log('index.html généré (' + html.length + ' octets)');
}

module.exports = { wrap };
