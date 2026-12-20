// Draws the app icons (an original ring-and-dot mark) and writes them as PNGs.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

function png(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const c = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - c, y + 0.5 - c) / size;
      const notch = d > 0.3 && d < 0.36 && Math.cos(5 * Math.atan2(y + 0.5 - c, x + 0.5 - c) + Math.PI / 2) > 0.8;
      const lit = d < 0.07 || (d > 0.21 && d < 0.28) || notch;
      raw.set(lit ? [199, 154, 82] : [11, 23, 24], y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  writeFileSync(new URL(`../public/${name}.png`, import.meta.url), png(size));
}
