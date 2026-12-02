// Makes the favicons and the social share image (og.png) in the red, white and blue brand.
// Run with: npm run icons
// Sources are the finished brand files in assets/brand/ (letters already turned into shapes,
// so no fonts are needed): favicon.svg (the FF mark), icon-tile.svg (mark on a cream square,
// for phone home screens) and og.svg (the 1200x630 share image).
//   public/img/favicon.ico, favicon.svg, favicon-32.png, favicon-512.png, apple-touch-icon.png, og.png
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const brand = (f) => fs.readFileSync(path.join(root, 'assets/brand', f));
const img = path.join(root, 'public/img');
const png = (svg, size) => sharp(svg, { density: 1200 }).resize(size, size).png().toBuffer();

fs.copyFileSync(path.join(root, 'assets/brand/favicon.svg'), path.join(img, 'favicon.svg'));
fs.writeFileSync(path.join(img, 'favicon-32.png'), await png(brand('favicon.svg'), 32));
fs.writeFileSync(path.join(img, 'favicon-512.png'), await png(brand('favicon.svg'), 512));
// Apple adds its own rounded corners, so the touch icon is the mark on a full cream square.
fs.writeFileSync(path.join(img, 'apple-touch-icon.png'), await png(brand('icon-tile.svg'), 180));

// favicon.ico holding 16, 32 and 48px PNGs.
const sizes = [16, 32, 48];
const pngs = await Promise.all(sizes.map((n) => png(brand('favicon.svg'), n)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((n, i) => {
  const o = 6 + 16 * i;
  header.writeUInt8(n, o); header.writeUInt8(n, o + 1); header.writeUInt8(0, o + 2); header.writeUInt8(0, o + 3);
  header.writeUInt16LE(1, o + 4); header.writeUInt16LE(32, o + 6);
  header.writeUInt32LE(pngs[i].length, o + 8); header.writeUInt32LE(offset, o + 12);
  offset += pngs[i].length;
});
fs.writeFileSync(path.join(img, 'favicon.ico'), Buffer.concat([header, ...pngs]));

await sharp(brand('og.svg')).png().toFile(path.join(img, 'og.png'));
console.log('Wrote favicons and og.png');
