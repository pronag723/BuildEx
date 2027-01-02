
export const IMAGE_PRESETS = {
  avatar: { maxWidth: 512, maxHeight: 512, quality: 0.85 },
  banner: { maxWidth: 1920, maxHeight: 1080, quality: 0.82 },
  portfolio: { maxWidth: 1600, maxHeight: 1600, quality: 0.82 },
};

const RECOMPRESSABLE = new Set(["image/jpeg", "image/png", "image/webp"]);

function canCompress(file) {
  return (
    typeof document !== "undefined" &&
    typeof createImageBitmap !== "undefined" &&
    file &&
    RECOMPRESSABLE.has(file.type)
  );
}

function pickOutputType(sourceType) {
  if (typeof document !== "undefined") {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const webpUrl = canvas.toDataURL("image/webp");
      if (webpUrl.startsWith("data:image/webp")) return "image/webp";
    } catch {
    }
  }
  return sourceType === "image/png" ? "image/png" : "image/jpeg";
}

function extensionFor(mimeType) {
  if (mimeType === "image/webp") return "webp";
  if (mimeType === "image/png") return "png";
  return "jpg";
}

export async function compressImage(file, preset = IMAGE_PRESETS.portfolio) {
  if (!canCompress(file)) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const { width: srcW, height: srcH } = bitmap;
    if (!srcW || !srcH) {
      bitmap.close?.();
      return file;
    }

    const scale = Math.min(1, preset.maxWidth / srcW, preset.maxHeight / srcH);
    const outW = Math.max(1, Math.round(srcW * scale));
    const outH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close?.();
      return file;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, outW, outH);
    bitmap.close?.();

    const outType = pickOutputType(file.type);
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, outType, preset.quality)
    );
    if (!blob) return file;

    if (blob.size >= file.size) return file;

    const baseName = (file.name || "image").replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.${extensionFor(outType)}`, {
      type: outType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}
