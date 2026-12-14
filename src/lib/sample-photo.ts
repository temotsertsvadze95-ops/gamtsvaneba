/**
 * Tiny dependency-free PNG generator for demo "field photos".
 * Each scene matches what a real photo in that context would show.
 */
import zlib from "zlib";

export type PhotoScene = "tree" | "damaged" | "dried" | "sapling" | "flowers" | "lawn" | "pruned" | "pipe";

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
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * Math.max(0, Math.min(1, t)))) as RGB;
/** cheap deterministic texture noise in [-1, 1] */
const noise = (x: number, y: number, s: number) => Math.sin(x * 12.9898 + y * 78.233 + s * 37.719) * 43758.5453 % 1;

export function samplePhoto(scene: PhotoScene, variant = 0, w = 480, h = 360): Buffer {
  const horizon = scene === "lawn" || scene === "flowers" ? 0.38 : scene === "pipe" ? 0.3 : 0.62;
  const sky: [RGB, RGB] = variant % 3 === 2 ? [[176, 196, 214], [226, 232, 238]] : [[120, 180, 232], [214, 234, 250]];
  const groundTop: RGB = scene === "pipe" ? [120, 110, 96] : [104, 168, 76];
  const groundBottom: RGB = scene === "pipe" ? [92, 84, 72] : [58, 110, 44];
  const cx = w * (0.4 + ((variant * 37) % 25) / 100);
  const cy = h * 0.38;
  const r = h * (scene === "sapling" ? 0.09 : 0.24);
  const treeGreens: RGB[] = [[46, 125, 50], [85, 139, 47], [104, 159, 56]];
  const canopyByScene: Partial<Record<PhotoScene, RGB>> = {
    tree: treeGreens[variant % 3],
    damaged: [92, 128, 48],
    dried: [150, 112, 58],
    sapling: [110, 170, 60],
    pruned: [60, 130, 56],
  };
  const canopy: RGB = canopyByScene[scene] ?? treeGreens[0];
  const flowerColors: RGB[] = [[220, 60, 80], [250, 200, 40], [190, 90, 200], [250, 250, 250], [240, 120, 40]];

  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const gy = (y - h * horizon) / (h * (1 - horizon));
      let c: RGB = y < h * horizon ? mix(sky[0], sky[1], y / (h * horizon)) : mix(groundTop, groundBottom, gy);
      const n = noise(x, y, variant);
      if (y >= h * horizon) c = mix(c, [30, 60, 25], 0.08 + n * 0.06);

      if (scene === "tree" || scene === "damaged" || scene === "dried" || scene === "pruned" || scene === "sapling") {
        const trunkW = scene === "sapling" ? w * 0.008 : w * 0.026;
        const trunkTop = scene === "sapling" ? cy + r * 0.6 : cy;
        if (Math.abs(x - cx) < trunkW && y > trunkTop && y < h * 0.72) c = [96, 66, 40];
        if (scene === "sapling" && Math.abs(x - (cx + w * 0.03)) < 2 && y > cy - r * 0.2 && y < h * 0.73) c = [170, 140, 90]; // support stake
        const d = Math.hypot(x - cx, (y - cy) * 1.1);
        const edge = r + Math.sin(x * 0.3 + y * 0.2) * 4;
        if (scene === "pruned") {
          // trimmed, rounder crown with lighter cut ends
          if (d < r * 0.82) c = mix(canopy, [20, 60, 20], (d / r) * 0.5);
        } else if (scene === "dried") {
          // sparse, brown, with visible branches
          if (d < edge && n > 0.15) c = mix(canopy, [90, 60, 30], (d / r) * 0.6);
          const branch = Math.abs((x - cx) - (y - cy) * 0.8) < 2 || Math.abs((x - cx) + (y - cy) * 0.9) < 2;
          if (d < r * 0.9 && branch) c = [80, 56, 34];
        } else if (d < edge) {
          c = mix(canopy, [20, 60, 20], (d / r) * 0.45);
        }
        if (scene === "damaged") {
          // broken branch hanging down to the right
          const bx = x - (cx + r * 0.5);
          const by = y - (cy + r * 0.35);
          if (bx > 0 && bx < r * 0.9 && Math.abs(by - bx * 0.9) < 3.5) c = [110, 74, 44];
          if (Math.hypot(x - (cx + r * 1.2), y - (cy + r * 1.15)) < r * 0.28 && n > -0.2) c = [120, 150, 60];
        }
      }
      if (scene === "flowers" && y > h * 0.55) {
        const bed = Math.abs((x / w - 0.5) * 2) < 0.85;
        if (bed) c = mix([96, 70, 50], [70, 50, 36], gy); // soil
        const gx = (x % 28) - 14;
        const gyy = ((y + Math.floor(x / 28) * 9) % 26) - 13;
        if (bed && Math.hypot(gx, gyy) < 7) c = flowerColors[(Math.floor(x / 28) + Math.floor(y / 26) + variant) % flowerColors.length];
        else if (bed && Math.hypot(gx, gyy) < 10) c = [60, 130, 50];
      }
      if (scene === "lawn") {
        // sprinkler water arcs
        const ax = x - w * 0.5;
        const ay = y - h * 0.9;
        const rr = Math.hypot(ax, ay);
        if (ay < 0 && Math.abs(rr - h * 0.45) < 2 && n > 0) c = mix(c, [220, 240, 255], 0.75);
        if (ay < 0 && Math.abs(rr - h * 0.32) < 2 && n > 0.2) c = mix(c, [220, 240, 255], 0.75);
        if (Math.abs(x - w * 0.5) < 5 && y > h * 0.86) c = [70, 70, 70];
      }
      if (scene === "pipe") {
        const py = h * 0.62;
        if (Math.abs(y - py) < 14 && x > w * 0.05 && x < w * 0.95) c = mix([150, 150, 150], [90, 90, 90], Math.abs(y - py) / 14);
        if (Math.hypot(x - w * 0.55, y - py) < 9) c = [40, 40, 40]; // crack
        if (Math.hypot((x - w * 0.55) * 0.5, y - (py + 40)) < 34) c = mix([120, 160, 200], c, 0.35); // puddle
        if (Math.abs(x - w * 0.55 - (y - py) * 0.2) < 3 && y < py && y > py - 60 && n > -0.3) c = [190, 220, 245]; // spray
      }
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
