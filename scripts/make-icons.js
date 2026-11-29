// Génère les icônes de l'application (PNG 192/512/180 et SVG) sans dépendance :
// petit rasteriseur avec suréchantillonnage + encodeur PNG maison (zlib de Node).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const TEAL = [14, 124, 115], TEAL_DARK = [10, 99, 92], WHITE = [255, 255, 255], AMBER = [242, 184, 75], INK = [20, 34, 32];

function crcTable() { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; }
const CRC = crcTable();
function crc32(buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function png(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) { raw[y * (width * 4 + 1)] = 0; rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// Scène en coordonnées normalisées (0..1). Retourne la couleur RGBA du point.
function shade(x, y, opts) {
  const { radius, transparentCorners } = opts;
  // Fond : carré arrondi
  const dx = Math.max(Math.abs(x - 0.5) - (0.5 - radius), 0), dy = Math.max(Math.abs(y - 0.5) - (0.5 - radius), 0);
  const inSquare = Math.hypot(dx, dy) <= radius;
  if (!inSquare && transparentCorners) return [0, 0, 0, 0];
  // Dégradé léger du fond
  const t = (x + y) / 2; const bg = TEAL.map((c, i) => Math.round(c * (1 - t) + TEAL_DARK[i] * t));
  let col = bg;
  const cx = x - 0.5, cy = y - 0.5, r = Math.hypot(cx, cy);
  // Anneau de la boussole
  if (r <= 0.345 && r >= 0.285) col = WHITE;
  // Petits repères cardinaux
  for (const a of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    const px = Math.sin(a) * 0.245, py = -Math.cos(a) * 0.245;
    if (Math.hypot(cx - px, cy - py) <= 0.018) col = WHITE;
  }
  // Aiguille inclinée : moitié nord ambre, moitié sud claire
  const ang = -Math.PI / 5; const ux = cx * Math.cos(ang) - cy * Math.sin(ang), uy = cx * Math.sin(ang) + cy * Math.cos(ang);
  const L = 0.25, W = 0.085;
  if (uy <= 0 && uy >= -L && Math.abs(ux) <= W * (1 + uy / L)) col = AMBER;
  if (uy >= 0 && uy <= L && Math.abs(ux) <= W * (1 - uy / L)) col = [214, 232, 229];
  // Moyeu
  if (r <= 0.045) col = INK;
  if (r <= 0.022) col = WHITE;
  return [col[0], col[1], col[2], 255];
}

function render(size, opts) {
  const SS = 4; const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const c = shade((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size, opts);
      r += c[0] * c[3]; g += c[1] * c[3]; b += c[2] * c[3]; a += c[3];
    }
    const n = SS * SS; const i = (y * size + x) * 4;
    if (a > 0) { out[i] = Math.round(r / a); out[i + 1] = Math.round(g / a); out[i + 2] = Math.round(b / a); } out[i + 3] = Math.round(a / n);
  }
  return png(size, size, out);
}

const dir = path.join(__dirname, '..', 'icons'); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'icon-192.png'), render(192, { radius: 0.22, transparentCorners: true }));
fs.writeFileSync(path.join(dir, 'icon-512.png'), render(512, { radius: 0.22, transparentCorners: true }));
fs.writeFileSync(path.join(dir, 'maskable-512.png'), render(512, { radius: 0, transparentCorners: false }));
fs.writeFileSync(path.join(dir, 'apple-touch-icon.png'), render(180, { radius: 0, transparentCorners: false }));
fs.writeFileSync(path.join(dir, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0E7C73"/><stop offset="1" stop-color="#0A635C"/></linearGradient></defs>
<rect width="100" height="100" rx="22" fill="url(#g)"/>
<circle cx="50" cy="50" r="31.5" fill="none" stroke="#fff" stroke-width="6"/>
<g fill="#fff"><circle cx="50" cy="25.5" r="1.8"/><circle cx="74.5" cy="50" r="1.8"/><circle cx="50" cy="74.5" r="1.8"/><circle cx="25.5" cy="50" r="1.8"/></g>
<g transform="rotate(36 50 50)"><path d="M50 25 L58.5 50 L41.5 50 Z" fill="#F2B84B"/><path d="M50 75 L58.5 50 L41.5 50 Z" fill="#D6E8E5"/></g>
<circle cx="50" cy="50" r="4.5" fill="#142220"/><circle cx="50" cy="50" r="2.2" fill="#fff"/>
</svg>
`);
console.log('Icônes générées dans icons/');
