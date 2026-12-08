"use client";

import { useQuery } from "convex/react";
import { useParams } from "next/navigation";

import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";

/** El proyecto de la URL (`/p/[id]`): undefined mientras carga, null si no existe o no es tuyo. */
export function useProject() {
  const { id } = useParams<{ id: string }>();
  // Un id mal formado haría fallar la consulta: se valida con la forma de los ids de Convex.
  const valid = /^[a-z0-9]{20,40}$/.test(id);
  const project = useQuery(api.projects.get, valid ? { id: id as Id<"projects"> } : "skip");
  return valid ? project : null;
}

/** El proyecto tal como lo devuelve `projects.get` (con la URL de su modelo subido, si hay). */
export type Project = NonNullable<ReturnType<typeof useProject>>;
