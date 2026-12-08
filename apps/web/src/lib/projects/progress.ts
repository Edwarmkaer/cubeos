/** Pasos de un proyecto (docs/specs/proyectos.md §4.3) y cuál toca ahora. */

export type ProjectLike = {
  _id: string;
  model: { kind: string };
  assemblyDone: string[];
  assemblyTotal?: number;
  codeDone: boolean;
  firstReadingAt?: number;
};

export type StepId = "armado" | "codigo" | "conectar" | "tablero";
export type Step = { id: StepId; title: string; detail: string; done: boolean };

export function projectSteps(p: ProjectLike): Step[] {
  const steps: Step[] = [];
  if (p.model.kind !== "none" && (p.assemblyTotal ?? 0) > 0) {
    const total = p.assemblyTotal ?? 0;
    steps.push({
      id: "armado",
      title: "Arma tu proyecto",
      detail: `Sigue el paso a paso con el modelo 3D · ${Math.min(p.assemblyDone.length, total)}/${total}`,
      done: p.assemblyDone.length >= total,
    });
  }
  steps.push(
    {
      id: "codigo",
      title: "Escribe el código de tu placa",
      detail: "Envía una línea JSON por lectura. La guía trae el formato y ejemplos para Arduino y ESP32.",
      done: p.codeDone,
    },
    {
      id: "conectar",
      title: "Conecta la placa",
      detail: "Por USB desde Chrome o Edge. Verás cada línea en el Monitor.",
      done: p.firstReadingAt !== undefined,
    },
    {
      id: "tablero",
      title: "Usa tu tablero",
      detail: "Organiza los bloques con los datos que llegan.",
      done: p.firstReadingAt !== undefined,
    },
  );
  return steps;
}

/** El primer paso sin hacer; con todo hecho, el tablero. */
export function nextStep(p: ProjectLike): Step {
  const steps = projectSteps(p);
  return steps.find((s) => !s.done) ?? steps.at(-1)!;
}

/** Texto corto del siguiente paso para la lista de proyectos. */
export function nextStepLabel(p: ProjectLike): string {
  const s = nextStep(p);
  if (s.done) return "Listo · abre el tablero";
  return { armado: "Sigue el armado", codigo: "Escribe el código", conectar: "Conecta tu placa", tablero: "Abre el tablero" }[s.id];
}
