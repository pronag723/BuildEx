
export const WORK_SIZES = {
  s: { cols: 2, rows: 2, label: "1×1" },
  w: { cols: 4, rows: 2, label: "2×1" },
  t: { cols: 2, rows: 4, label: "1×2" },
  l: { cols: 4, rows: 4, label: "2×2" },
};

export const WORK_SIZE_KEYS = Object.keys(WORK_SIZES);

export const DEFAULT_WORK_SIZE = "s";

export function normalizeWorkSize(value) {
  return Object.hasOwn(WORK_SIZES, value) ? value : DEFAULT_WORK_SIZE;
}

export function sizeFor(cols, rows) {
  if (cols === 4) return rows === 4 ? "l" : "w";
  return rows === 4 ? "t" : "s";
}

export function spanMetrics(cell, gap) {
  return { span2: cell * 2 + gap, span4: cell * 4 + gap * 3 };
}

export function resizeOutline(startW, startH, dx, dy, { span2, span4 }) {
  const clamp = (v) => Math.max(span2 * 0.75, Math.min(span4 * 1.06, v));
  return { w: clamp(startW + dx), h: clamp(startH + dy) };
}

export function snapSize(w, h, { span2, span4 }) {
  const half = (span2 + span4) / 2;
  return sizeFor(w > half ? 4 : 2, h > half ? 4 : 2);
}

export function moveItem(list, fromId, toId) {
  const from = list.findIndex((x) => x.id === fromId);
  const to = list.findIndex((x) => x.id === toId);
  if (from < 0 || to < 0 || from === to) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
