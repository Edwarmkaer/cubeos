/** Dónde está el `.glb` de la representación de un proyecto. */

export type ModelRef =
  | { kind: "none" }
  | { kind: "kit"; kitSlug: string }
  | { kind: "upload"; storageId: string }
  | { kind: "library"; boardSlug: string };

/** Kits y placas genéricas viven en /models; los modelos subidos necesitan su URL firmada (`uploadUrl`). */
export function modelUrl(model: ModelRef, uploadUrl?: string | null): string | null {
  switch (model.kind) {
    case "kit":
      return `/models/${model.kitSlug}.glb`;
    case "library":
      return `/models/boards/${model.boardSlug}.glb`;
    case "upload":
      return uploadUrl ?? null;
    default:
      return null;
  }
}
