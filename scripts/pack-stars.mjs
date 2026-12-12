import { readFileSync, writeFileSync } from 'node:fs';

// Input precision is 0.01 degree and 0.1 magnitude. Preserve each value exactly.
const rows = JSON.parse(readFileSync(new URL('../data/stars.json', import.meta.url)));
for (const mobile of [false, true]) {
  const stars = mobile ? rows.filter(row => row[2] <= 6.5) : rows;
  const bytes = Buffer.alloc(stars.length * 6);
  stars.forEach(([ra, dec, mag, bv], i) => {
    const k = i * 6;
    bytes.writeUInt16LE(Math.round(ra * 100), k);
    bytes.writeInt16LE(Math.round(dec * 100), k + 2);
    bytes.writeInt8(Math.round(mag * 10), k + 4);
    bytes.writeInt8(Math.round(bv * 10), k + 5);
  });
  const name = mobile ? 'stars-mobile.bin' : 'stars.bin';
  writeFileSync(new URL('../public/' + name, import.meta.url), bytes);
}
