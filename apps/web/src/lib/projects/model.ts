/** Dónde está el `.glb` de la representación de un proyecto. */

import { kitModelUrl } from "../kits.ts";

export type ModelRef =
  | { kind: "none" }
  | { kind: "kit"; kitSlug: string }
  | { kind: "upload"; storageId: string }
  | { kind: "library"; boardSlug: string };

/** Kits y placas genéricas viven en /models; los modelos subidos necesitan su URL firmada (`uploadUrl`). */
export function modelUrl(model: ModelRef, uploadUrl?: string | null): string | null {
  switch (model.kind) {
    case "kit":
      return kitModelUrl(model.kitSlug);
    case "library":
      return `/models/boards/${model.boardSlug}.glb`;
    case "upload":
      return uploadUrl ?? null;
    default:
      return null;
  }
}
