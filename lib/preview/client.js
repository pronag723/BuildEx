"use client";


export const MAX_SOURCE_BYTES = 200 * 1024 * 1024;

export const PREVIEW_FORMATS = [".schem", ".litematic", ".zip"];

export function previewFormatOf(name) {
  const n = String(name || "").toLowerCase();
  if (n.endsWith(".schem")) return "schem";
  if (n.endsWith(".litematic")) return "litematic";
  if (n.endsWith(".zip")) return "world";
  return null;
}

export async function generatePreview(file, onProgress, area = null) {
  const { PreviewError, clipFromArea } = await import("./voxels");
  const format = previewFormatOf(file?.name);
  if (!format) {
    throw new PreviewError("Pick a .schem, .litematic or world .zip file.", "unsupported");
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new PreviewError("This file is too large to open in the browser.", "too_large");
  }
  await new Promise((r) => setTimeout(r, 30));
  const bytes = new Uint8Array(await file.arrayBuffer());
  const clip = clipFromArea(area);

  if (format === "world") {
    const { buildWorldPreview } = await import("./world");
    return buildWorldPreview(bytes, onProgress, clip);
  }
  const { buildSchemPreview, buildLitematicPreview } = await import("./schematic");
  return format === "schem"
    ? buildSchemPreview(bytes, onProgress, clip)
    : buildLitematicPreview(bytes, onProgress, clip);
}
