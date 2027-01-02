
import { decompressSync } from "fflate";
import { parseNbt } from "./nbt";
import { isAir } from "./blockColors";

const SECTOR = 4096;

function readRegionChunks(bytes) {
  if (!bytes || bytes.length < SECTOR * 2) return [];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks = [];

  for (let i = 0; i < 1024; i++) {
    const entry = view.getUint32(i * 4, false);
    const offsetSectors = entry >>> 8;
    const sectorCount = entry & 0xff;
    if (offsetSectors === 0 || sectorCount === 0) continue;

    const start = offsetSectors * SECTOR;
    if (start + 5 > bytes.length) continue;

    const length = view.getUint32(start, false);
    const compression = view.getUint8(start + 4);
    const dataStart = start + 5;
    const dataEnd = dataStart + (length - 1);
    if (length <= 1 || dataEnd > bytes.length) continue;

    const payload = bytes.subarray(dataStart, dataEnd);
    try {
      const raw = compression === 3 ? payload : decompressSync(payload);
      chunks.push(parseNbt(raw));
    } catch {
    }
  }
  return chunks;
}

function bitsForPalette(paletteLen) {
  if (paletteLen <= 1) return 0;
  let bits = 0;
  let n = paletteLen - 1;
  while (n > 0) {
    bits++;
    n >>= 1;
  }
  return Math.max(4, bits);
}

function forEachSectionBlock(palette, data, visit) {
  if (!palette || palette.length === 0) return;

  if (palette.length === 1) {
    const name = palette[0]?.Name;
    if (isAir(name)) return;
    for (let idx = 0; idx < 4096; idx++) visit(idx, name);
    return;
  }

  if (!data || data.length === 0) return;
  const bits = bitsForPalette(palette.length);
  const valuesPerLong = Math.floor(64 / bits);
  const mask = (1n << BigInt(bits)) - 1n;
  const names = palette.map((p) => p?.Name || "minecraft:air");

  for (let idx = 0; idx < 4096; idx++) {
    const longIndex = Math.floor(idx / valuesPerLong);
    if (longIndex >= data.length) break;
    const within = idx % valuesPerLong;
    const word = BigInt.asUintN(64, data[longIndex]);
    const pi = Number((word >> BigInt(within * bits)) & mask);
    const name = names[pi];
    if (name && !isAir(name)) visit(idx, name);
  }
}

export function forEachBlockInRegion(regionBytes, visit, bounds) {
  const chunks = readRegionChunks(regionBytes);

  for (const chunk of chunks) {
    const root = chunk.Level || chunk;
    const sections = chunk.sections || root.Sections || root.sections;
    if (!sections || sections.length === 0) continue;

    const chunkX = numberOf(chunk.xPos ?? root.xPos);
    const chunkZ = numberOf(chunk.zPos ?? root.zPos);
    if (chunkX === null || chunkZ === null) continue;
    const baseX = chunkX * 16;
    const baseZ = chunkZ * 16;

    if (
      bounds &&
      (baseX + 15 < bounds.minX ||
        baseX > bounds.maxX ||
        baseZ + 15 < bounds.minZ ||
        baseZ > bounds.maxZ)
    ) {
      continue;
    }

    for (const section of sections) {
      const sy = numberOf(section.Y);
      if (sy === null) continue;

      const baseY = sy * 16;
      if (bounds && (baseY + 15 < bounds.minY || baseY > bounds.maxY)) continue;

      const bs = section.block_states;
      const palette = bs ? bs.palette : section.Palette;
      const data = bs ? bs.data : section.BlockStates;
      if (!palette) continue;

      forEachSectionBlock(palette, data, (idx, name) => {
        const lx = idx & 15;
        const lz = (idx >> 4) & 15;
        const ly = (idx >> 8) & 15;
        const wx = baseX + lx;
        const wy = baseY + ly;
        const wz = baseZ + lz;
        if (
          bounds &&
          (wx < bounds.minX ||
            wx > bounds.maxX ||
            wy < bounds.minY ||
            wy > bounds.maxY ||
            wz < bounds.minZ ||
            wz > bounds.maxZ)
        ) {
          return;
        }
        visit(wx, wy, wz, name);
      });
    }
  }
}

export function regionCoords(path) {
  const m = /r\.(-?\d+)\.(-?\d+)\.mca$/i.exec(path || "");
  if (!m) return null;
  return { rx: parseInt(m[1], 10), rz: parseInt(m[2], 10) };
}

export function regionInRange(path, center, radius) {
  const rc = regionCoords(path);
  if (!rc) return true;
  const rxMin = Math.floor((center.x - radius) / 512);
  const rxMax = Math.floor((center.x + radius) / 512);
  const rzMin = Math.floor((center.z - radius) / 512);
  const rzMax = Math.floor((center.z + radius) / 512);
  return rc.rx >= rxMin && rc.rx <= rxMax && rc.rz >= rzMin && rc.rz <= rzMax;
}

function numberOf(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "bigint") return Number(v);
  if (typeof v === "number") return v;
  return null;
}

export function isRegionEntry(path) {
  return /(^|\/)region\/.*\.mca$/i.test(path) || /\.mca$/i.test(path);
}
