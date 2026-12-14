/** Tiny dependency-free PNG generator for demo "field photos" (sky, ground, a tree). */
import zlib from "zlib";

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Buffer) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;

export function samplePhoto(variant: number, w = 480, h = 360): Buffer {
  const canopies: RGB[] = [[46, 125, 50], [104, 159, 56], [139, 110, 52], [85, 139, 47], [161, 136, 70]];
  const canopy = canopies[variant % canopies.length];
  const cx = w * (0.35 + ((variant * 37) % 30) / 100);
  const cy = h * 0.4;
  const r = h * 0.24;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      let c: RGB = y < h * 0.62 ? mix([135, 190, 235], [220, 238, 250], y / (h * 0.62)) : mix([96, 160, 72], [62, 112, 48], (y - h * 0.62) / (h * 0.38));
      // trunk
      if (Math.abs(x - cx) < w * 0.025 && y > cy && y < h * 0.7) c = [96, 66, 40];
      // canopy (slightly noisy circle)
      const d = Math.hypot(x - cx, (y - cy) * 1.1);
      if (d < r + Math.sin(x * 0.3 + y * 0.2) * 4) c = mix(canopy, [20, 60, 20], Math.min(1, d / r) * 0.45);
      const o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = c[0];
      raw[o + 1] = c[1];
      raw[o + 2] = c[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
