// A Minecraft world .zip → preview. Reads only region/*.mca (and, with an
// area, only the regions near it) through anvil.js into the shared collector.

import { buildSchemPreview, buildLitematicPreview } from "./schematic";
import { unzipSync } from "fflate";
import { forEachBlockInRegion, isRegionEntry, regionInRange } from "./anvil";
import { createCollector, PreviewError } from "./voxels";

export function buildWorldPreview(zipBytes, onProgress, clip = null) {
  onProgress?.(0.05);
  let files, total = 0, hasWorld = false;
  const schemes = [];
  try {
    files = unzipSync(zipBytes, {
      filter: (f) => {
        if (!isRegionEntry(f.name)) {
          if (/\.(schem|litematic)$/i.test(f.name) && !f.name.startsWith("__MACOSX/")) schemes.push(f.name);
          return false;
        }
        hasWorld = true;
        if (clip && !regionInRange(f.name, clip.center, clip.radius)) return false;
        total += f.originalSize;
        if (total > 256 * 1024 * 1024) throw new PreviewError("Choose a smaller area.", "too_large");
        return true;
      },
    });
    if (!hasWorld && schemes.length === 1) {
      const [name] = schemes;
      const single = unzipSync(zipBytes, { filter: f => f.name === name && f.originalSize <= 200 * 1024 * 1024 });
      if (!single[name]) throw new PreviewError("Schematic too large.", "too_large");
      const build = name.toLowerCase().endsWith(".schem") ? buildSchemPreview : buildLitematicPreview;
      return build(single[name], onProgress, clip);
    }
  } catch (e) {
    if (e instanceof PreviewError) throw e;
    throw new PreviewError("Could not read the .zip archive.", "parse_failed");
  }
  const names = Object.keys(files);
  if (names.length === 0) {
    throw clip
      ? new PreviewError("Nothing was found in that area.", "needs_area")
      : new PreviewError("There is no world in this archive (no region/*.mca files).", "unsupported");
  }
  onProgress?.(0.1);

  const collector = createCollector({ clip, format: "world" });
  for (let i = 0; i < names.length; i++) {
    forEachBlockInRegion(files[names[i]], collector.visit, clip);
    onProgress?.(0.1 + 0.6 * ((i + 1) / names.length));
  }
  return collector.finish(onProgress);
}
