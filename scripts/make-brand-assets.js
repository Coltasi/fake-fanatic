// Email images in the red, white and blue brand. Run with: npm run brand
// Writes public/email/* (served from /email/ and loaded by the Nitrosend emails):
//   logo.png          the FF mark + "Fake Fanatic" wordmark (from assets/brand/ff-logo-horizontal.svg)
//   welcome.jpg, weekly.jpg, super-bowl.jpg   1200x680 banners (shown at 600px)
// Headlines are baked into the images because email apps can't load web fonts.
// The headline font (Bricolage Grotesque ExtraBold, SIL Open Font License) lives in assets/fonts,
// so nothing is downloaded at build time.
import fs from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const C = { navy: '#0F2A66', white: '#FFFFFF', red: '#E1262D', blue: '#1E4FB5', soft: '#C9D6F2' };
const serif = opentype.loadSync(path.join(root, 'assets/fonts/BricolageGrotesque-ExtraBold.woff'));

// Text as an SVG path with letter-spacing in em (negative = tighter).
function textPath(str, x, y, size, tracking = -0.03) {
  let d = '', cx = x;
  for (const g of serif.stringToGlyphs(str)) {
    d += g.getPath(cx, y, size).toPathData(2);
    cx += (g.advanceWidth / serif.unitsPerEm) * size + tracking * size;
  }
  return { d, width: cx - x - tracking * size };
}

const emailDir = path.join(root, 'public/email');
fs.mkdirSync(emailDir, { recursive: true });

// Banner: colour photo, navy fade at the bottom, white headline,
// a short line above it in pale blue and a red/white/blue stripe under it.
async function banner(file, photo, lines, { kicker, focus = 'centre', size = 96, crop } = {}) {
  const W = 1200, H = 680, X = 64;
  let src = sharp(path.join(root, 'assets/photos', photo));
  if (crop) src = sharp(await src.extract(crop).toBuffer());
  const img = await src.resize(W, H, { fit: 'cover', position: focus }).toBuffer();
  const lh = size * 1.04;
  const bottom = H - 104;
  const head = lines.map((s, i) => textPath(s, X, bottom - (lines.length - 1 - i) * lh, size).d).join('');
  const kickY = bottom - (lines.length - 1) * lh - size - 18;
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.2" stop-color="${C.navy}" stop-opacity="0"/><stop offset="1" stop-color="${C.navy}" stop-opacity="0.92"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    ${kicker ? `<path d="${textPath(kicker, X, kickY, 34, 0).d}" fill="${C.soft}"/>` : ''}
    <path d="${head}" fill="${C.white}"/>
    <rect x="${X}" y="${bottom + 32}" width="132" height="6" fill="${C.red}"/><rect x="${X}" y="${bottom + 38}" width="132" height="4" fill="${C.white}"/><rect x="${X}" y="${bottom + 42}" width="132" height="6" fill="${C.blue}"/>
  </svg>`;
  await sharp(img).composite([{ input: Buffer.from(overlay) }]).jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(emailDir, file));
}

// Logo (mark + wordmark), 2x for a 220px-wide display.
await sharp(fs.readFileSync(path.join(root, 'assets/brand/ff-logo-horizontal.svg')), { density: 600 })
  .resize({ width: 440 }).png({ compressionLevel: 9 }).toFile(path.join(emailDir, 'logo.png'));

await banner('welcome.jpg', 'confused-fan.png', ['You\u2019re on the list.'], { kicker: 'This is you. For now.', focus: 'top', size: 104 });
await banner('weekly.jpg', 'lp-stadium-night.jpg', ['This week\u2019s cheat sheet'], { kicker: 'Free every Tuesday', size: 92 });
await banner('super-bowl.jpg', 'confused-fan.png', ['Super Bowl party', 'survival guide'], { kicker: 'Sunday, Feb 14', crop: { left: 600, top: 0, width: 776, height: 440 }, size: 88 });
console.log('Email images written.');
