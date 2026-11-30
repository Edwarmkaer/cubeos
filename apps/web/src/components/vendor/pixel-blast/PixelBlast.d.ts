import type { CSSProperties, JSX } from "react";

/** Tipos para el componente PixelBlast copiado de React Bits (JS sin tipos). */
export type PixelBlastProps = {
  variant?: "square" | "circle" | "triangle" | "diamond" | "cross" | "ring";
  pixelSize?: number;
  color?: string;
  accentColor?: string;
  className?: string;
  style?: CSSProperties;
  patternScale?: number;
  patternDensity?: number;
  pixelSizeJitter?: number;
  enableRipples?: boolean;
  rippleIntensityScale?: number;
  rippleThickness?: number;
  rippleSpeed?: number;
  autoPauseOffscreen?: boolean;
  speed?: number;
  transparent?: boolean;
  edgeFade?: number;
  noiseAmount?: number;
  softness?: number;
  smoothing?: number;
  glow?: number;
  twinkle?: number;
  drift?: number;
  driftAngle?: number;
  hoverEffect?: "none" | "grow" | "reveal";
  hoverRadius?: number;
  autoRipple?: number;
  tiltX?: number;
  tiltY?: number;
  intro?: boolean;
  variation?: unknown;
  lightMode?: boolean;
  dpr?: number;
  /** Puntos extra (px del contenedor) que producen el efecto de hover, además del cursor. */
  brushes?: { points: { x: number; y: number }[] };
  /** Lienzo pintado sobre el plano del suelo (rojo: texto; verde: texto sin desvanecido de bordes). */
  textLayers?: {
    floor: HTMLCanvasElement | null;
    /** Región del plano que cubre el lienzo: [x, y, ancho, alto] normalizados, y hacia abajo. */
    rect?: [number, number, number, number];
    version: number;
    rendered?: boolean;
    wake?: () => void;
  };
};

declare function PixelBlast(props: PixelBlastProps): JSX.Element;
export default PixelBlast;
