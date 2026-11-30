// Proyección del suelo inclinado de PixelBlast (vendor/pixel-blast, `planeFor`), en px CSS y con y
// hacia abajo. La inclinación gira el plano alrededor del centro de la pantalla con una perspectiva de
// profundidad 1,25 × el lado mayor; como la profundidad escala con el tamaño, el resultado no depende
// de la densidad de píxeles.

type Mat3 = [number, number, number, number, number, number, number, number, number];

function multiply(a: Mat3, b: Mat3): Mat3 {
  const out = new Array(9).fill(0) as Mat3;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) out[r * 3 + c] += a[r * 3 + k] * b[k * 3 + c];
  return out;
}

function invert(m: Mat3): Mat3 {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    A / det,
    -(b * i - c * h) / det,
    (b * f - c * e) / det,
    B / det,
    (a * i - c * g) / det,
    -(a * f - c * d) / det,
    C / det,
    -(a * h - b * g) / det,
    (a * e - b * d) / det,
  ];
}

/** Funciones para pasar entre pantalla y plano del suelo para una inclinación `tiltX` (grados). */
export function floorPlane(width: number, height: number, tiltX: number) {
  const ax = (tiltX * Math.PI) / 180;
  const depth = Math.max(width, height) * 1.25;
  const cx = width / 2;
  const cy = height / 2;
  const tilt: Mat3 = [1, 0, 0, 0, Math.cos(ax), 0, 0, -Math.sin(ax) / depth, 1];
  const forward = multiply(multiply([1, 0, cx, 0, 1, cy, 0, 0, 1], tilt), [1, 0, -cx, 0, 1, -cy, 0, 0, 1]);
  const back = invert(forward);
  const apply = (m: Mat3, x: number, y: number) => {
    const z = m[6] * x + m[7] * y + m[8];
    return { x: (m[0] * x + m[1] * y + m[2]) / z, y: (m[3] * x + m[4] * y + m[5]) / z };
  };
  return {
    /** Punto de la pantalla → punto del plano. */
    toPlane: (x: number, y: number) => apply(back, x, y),
    /** Punto del plano → punto de la pantalla. */
    toScreen: (x: number, y: number) => apply(forward, x, y),
  };
}
