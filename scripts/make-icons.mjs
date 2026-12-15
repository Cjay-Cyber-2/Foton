// Generates Foton brand SVGs and PWA PNG icons from src/shared/brand-paths.json.
// Run: npm run icons
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const B = JSON.parse(fs.readFileSync(path.join(root, 'src/shared/brand-paths.json'), 'utf8'));
const out = path.join(root, 'public/brand');
fs.mkdirSync(out, { recursive: true });

const mark = ({ fills = B.fills, bg = B.canvas, gap = 1.6, star = B.bone } = {}) =>
  B.crescents.map((d, i) => `<path fill-rule="evenodd" d="${d}" fill="${fills[i]}"${gap ? ` stroke="${bg}" stroke-width="${gap}" paint-order="stroke"` : ''}/>`).join('') +
  `<path d="${B.aperture}" fill="${star}"/>`;

const svg = (inner, { size = 96, bg = null, pad = 0 } = {}) => {
  const s = 96 + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${s} ${s}" width="${size}" height="${size}">${bg ? `<rect x="${-pad}" y="${-pad}" width="${s}" height="${s}" fill="${bg}"/>` : ''}${inner}</svg>`;
};

const files = {
  'foton-mark.svg': svg(mark(), {}),
  'foton-mark-on-canvas.svg': svg(mark(), { bg: B.canvas, pad: 8 }),
  'foton-monochrome.svg': svg(mark({ fills: ['#F5F1EA', '#F5F1EA', '#F5F1EA'], star: '#F5F1EA' }), {}),
  'foton-monochrome-dark.svg': svg(mark({ fills: ['#0B1020', '#0B1020', '#0B1020'], bg: '#F5F1EA', star: '#0B1020' }), {}),
};
// Horizontal lockup: mark + lowercase wordmark (text uses the app's Space Grotesk; outline in design tools if needed).
files['foton-lockup.svg'] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 96" width="330" height="96">${mark({ gap: 1.6 })}<text x="110" y="66" font-family="'Space Grotesk', 'Inter', system-ui, sans-serif" font-size="56" font-weight="600" letter-spacing="-2.4" fill="${B.bone}">foton</text></svg>`;
for (const [n, c] of Object.entries(files)) fs.writeFileSync(path.join(out, n), c);
fs.copyFileSync(path.join(out, 'foton-mark.svg'), path.join(root, 'src/app/icon.svg'));

const png = (svgStr, size, file) => {
  const r = new Resvg(svgStr, { fitTo: { mode: 'width', value: size } });
  fs.writeFileSync(path.join(out, file), r.render().asPng());
};
png(svg(mark(), { bg: B.canvas, pad: 10 }), 192, 'icon-192.png');
png(svg(mark(), { bg: B.canvas, pad: 10 }), 512, 'icon-512.png');
// Maskable: keep the mark within the central 80% safe zone.
png(svg(mark(), { bg: B.canvas, pad: 26 }), 512, 'icon-maskable-512.png');
png(svg(mark(), { bg: B.canvas, pad: 14 }), 180, 'apple-touch-icon.png');
png(svg(mark({ gap: 2.4 }), { bg: B.canvas, pad: 4 }), 32, 'favicon-32.png');
png(svg(mark({ gap: 2.4 }), { bg: B.canvas, pad: 4 }), 16, 'favicon-16.png');
console.log('brand assets written to public/brand');
