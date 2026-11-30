/**
 * Pisadas del robot en píxeles del hero (origen arriba a la izquierda).
 * La escena 3D las escribe en cada fotograma y el fondo PixelBlast las lee como si fueran cursores.
 */
export const footprints: { points: { x: number; y: number }[] } = { points: [] };

/**
 * Máscara de texto que el suelo PixelBlast dibuja con su propio tramado, en el plano del suelo (la
 * frase y el logo). La escribe `landing-tagline.tsx`.
 */
export const floorText: {
  floor: HTMLCanvasElement | null;
  rect?: [number, number, number, number];
  version: number;
  rendered?: boolean;
  wake?: () => void;
} = { floor: null, version: 0 };
