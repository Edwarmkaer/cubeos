"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { canDrive, controlAxes, robotAnchor, useControlled } from "@/components/robot-control";

// Al tomar un robot aparecen cuatro flechas pintadas en su plano (en la araña, en el suelo), hechas
// de los mismos puntitos lavanda del suelo y girando con él. La de la tecla pulsada se enciende. Se
// van solas cuando ya lo has movido un rato.

const KEYS_MS = 3000; // cuánto tiempo moviéndolo hasta que las flechas se van
const KEYS_MIN_MS = 2500; // se quedan al menos esto aunque no lo mueva

// Dibujo en unidades del robot: x a su derecha, y hacia atrás (el frente es y negativo); 1 = radio.
// Una flecha apuntando al frente; las demás son la misma girada.
const ARROW = "M-0.24 -1.42 L0 -1.82 L0.24 -1.42 L0.1 -1.42 L0.1 -1.12 L-0.1 -1.12 L-0.1 -1.42Z";
const ARROWS = { up: 0, right: 90, down: 180, left: 270 } as const;

const noop = () => () => {};
const inView = (x: number, y: number) => x > 40 && x < window.innerWidth - 40 && y > 40 && y < window.innerHeight - 40;

export function RobotHint() {
  const controlled = useControlled();
  // Solo con ratón: en el servidor y en celular no se pinta nada.
  const enabled = useSyncExternalStore(noop, canDrive, () => false);
  const arrows = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!enabled) return;
    let shownAt: number | null = null;
    let moved = 0;
    let done = false;
    let last = performance.now();
    let raf = 0;
    const loop = () => {
      const now = performance.now();
      const dt = now - last;
      last = now;

      // Flechas: solo mientras se maneja, hasta que ya se movió un rato.
      const g = arrows.current;
      const a = controlled ? robotAnchor(controlled) : null;
      const arrowsOn = Boolean(a?.valid && a.f && a.s && inView(a.x, a.y)) && !done;
      if (controlled && arrowsOn && shownAt === null) shownAt = now;
      const axes = controlAxes();
      if (shownAt !== null && (axes.x || axes.y)) moved += dt;
      if (shownAt !== null && moved > KEYS_MS && now - shownAt > KEYS_MIN_MS) done = true;
      if (g) {
        if (a?.f && a.s) g.setAttribute("transform", `matrix(${a.s[0]} ${a.s[1]} ${-a.f[0]} ${-a.f[1]} ${a.x} ${a.y})`);
        g.style.opacity = arrowsOn && !done ? "1" : "0";
        const on: Record<string, boolean> = { up: axes.y > 0, down: axes.y < 0, left: axes.x < 0, right: axes.x > 0 };
        g.querySelectorAll<SVGPathElement>("[data-key]").forEach((k) => {
          k.dataset.on = String(Boolean(on[k.dataset.key ?? ""]));
        });
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [enabled, controlled]);

  if (!enabled) return null;
  return (
    <svg aria-hidden className="robot-guides pointer-events-none fixed inset-0 z-50 size-full overflow-visible">
      {/* Puntitos en unidades del robot: se achican con la distancia, como los del suelo. */}
      <defs>
        <pattern id="robot-dots" width="0.075" height="0.075" patternUnits="userSpaceOnUse">
          <circle cx="0.0375" cy="0.0375" r="0.015" />
        </pattern>
      </defs>
      <g ref={arrows} className="opacity-0 transition-opacity duration-200">
        {Object.entries(ARROWS).map(([key, deg]) => (
          <path key={key} data-key={key} d={ARROW} transform={`rotate(${deg})`} fill="url(#robot-dots)" />
        ))}
      </g>
    </svg>
  );
}
