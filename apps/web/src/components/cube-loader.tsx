// Basado en "Abstract Cube Isometric Loader" de himanshutamoli24 en 21st.dev
// (https://21st.dev/@himanshutamoli24/components/abstract-cube-isometric-loader):
// una matriz de puntos de 5×5 con forma de cubo isométrico, animada solo con CSS.
import "./cube-loader.css";

import { cn } from "@/lib/utils";

const PATTERN = ["00100", "01110", "10101", "11011", "01110"];
const COLS = 5;
const ROWS = 5;

const DOTS = PATTERN.flatMap((row, y) =>
  [...row].map((cell, x) => ({ key: `${y}-${x}`, active: cell === "1", x: x + 1, y: y + 1, delay: (y * COLS + x) * 0.04 })),
);

export function CubeLoader({
  dotSize = 6,
  gap = 4,
  speed = 1.2,
  className,
  label = "Cargando",
}: {
  dotSize?: number;
  gap?: number;
  speed?: number;
  className?: string;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn("cube-loader", className)}
      style={
        {
          "--dot-size": `${dotSize}px`,
          "--gap": `${gap}px`,
          "--cols": COLS,
          "--rows": ROWS,
          "--speed": `${speed}s`,
        } as React.CSSProperties
      }
    >
      {DOTS.map((d) => (
        <span
          key={d.key}
          className={d.active ? "active" : undefined}
          style={{ "--x": d.x, "--y": d.y, "--delay": `${d.delay}s` } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
