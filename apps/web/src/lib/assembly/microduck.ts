// Guía de armado del Microduck (Pollen Robotics, Apache-2.0) a partir de su CAD por piezas.
// El GLB guarda en cada malla `part` (pieza del CAD) y `body` (eslabón del MJCF); cada paso
// toma eslabones enteros y algunas piezas sueltas que se montan más tarde (carcasas, cara).

export type MicroduckStep = {
  id: string;
  title: string;
  instructions: string;
  /** Eslabones del MJCF que se montan en este paso. */
  bodies: string[];
  /** Piezas que se montan en este paso aunque su eslabón sea de otro. */
  parts?: string[];
};

export const microduckSteps: MicroduckStep[] = [
  {
    id: "tronco",
    title: "Base del tronco",
    instructions: "Coloca los dos servos XL330 de las caderas en la base del tronco, con sus rodamientos y el soporte de alimentación.",
    bodies: ["trunk_base"],
  },
  {
    id: "bateria",
    title: "Batería y conector",
    instructions: "Aloja la batería de 3200 mAh en el tronco y conecta el cable de 6 pines a la placa de alimentación.",
    bodies: [],
    parts: ["np_f550_f570_3200mah", "th_6p_l5_8_w5_8_p2_00_ls4_5_tl"],
  },
  {
    id: "cadera-izq",
    title: "Cadera izquierda",
    instructions: "Monta la pieza de giro (yaw) sobre el servo izquierdo y encaja la cadera que da el balanceo lateral (roll).",
    bodies: ["yaw2roll", "hip_l"],
  },
  {
    id: "muslo-izq",
    title: "Muslo izquierdo",
    instructions: "Une el muslo a la cadera con sus dos servos XL330 y cierra con la placa de rigidez.",
    bodies: ["upper_leg_left"],
  },
  {
    id: "pierna-izq",
    title: "Pierna y pie izquierdos",
    instructions: "Fija la pierna y el servo de la rodilla, después el tobillo con su rodamiento, el pie y la suela.",
    bodies: ["leg_left", "ankle_left"],
  },
  {
    id: "cadera-der",
    title: "Cadera derecha",
    instructions: "Repite la cadera del otro lado: pieza de giro sobre el servo derecho y cadera encima.",
    bodies: ["yaw2roll_2", "hip_l_2"],
  },
  {
    id: "muslo-der",
    title: "Muslo derecho",
    instructions: "Une el muslo derecho con sus dos servos y la placa de rigidez.",
    bodies: ["upper_leg_right"],
  },
  {
    id: "pierna-der",
    title: "Pierna y pie derechos",
    instructions: "Pierna, servo de la rodilla, tobillo, pie y suela del lado derecho.",
    bodies: ["leg_right", "ankle_right"],
  },
  {
    id: "cuello",
    title: "Cuello",
    instructions: "Monta la guía de cables con los servos del cuello y la pieza que inclina la cabeza (pitch).",
    bodies: ["cable_guide", "neck_pitch"],
  },
  {
    id: "cabeza",
    title: "Base de la cabeza",
    instructions: "Coloca la superficie de giro de la cabeza, la base de la carcasa con sus servos y la mandíbula.",
    bodies: ["yaw_bearing_surface", "bottom_head_shell", "jaw"],
  },
  {
    id: "cara",
    title: "Cara",
    instructions: "Encaja la cara, el ojo, la lente del flash y la parte blanda de la boca.",
    bodies: [],
    parts: ["face_part", "eye", "flash_lens", "soft_mouth_top"],
  },
  {
    id: "cierre",
    title: "Carcasas",
    instructions: "Cierra la cabeza con la carcasa superior y el tronco con las dos carcasas laterales.",
    bodies: [],
    parts: ["top_head_shell", "left_shell", "right_shell"],
  },
];

/** Paso en el que se monta una malla del GLB; -1 si ningún paso la reclama. */
export function stepOf(part: string, body: string, steps: MicroduckStep[] = microduckSteps): number {
  const byPart = steps.findIndex((s) => s.parts?.includes(part));
  if (byPart >= 0) return byPart;
  return steps.findIndex((s) => s.bodies.includes(body));
}

const NAMES: [RegExp, string][] = [
  [/^xl330_pg/, "Servo XL330 (piñones de plástico)"],
  [/^xl330_mg/, "Servo XL330 (piñones metálicos)"],
  [/^22x16x4_bearing/, "Rodamiento 22 × 16 × 4"],
  [/^bearing_f6700/, "Rodamiento F6700"],
  [/^np_f550/, "Batería 3200 mAh"],
  [/^th_6p/, "Conector de 6 pines"],
  [/^shaft_sleeve/, "Casquillo del eje"],
  [/^trunk_base/, "Base del tronco"],
  [/^power_support/, "Soporte de alimentación"],
  [/^(left|right)_shell/, "Carcasa lateral"],
  [/^yaw2roll/, "Pieza de giro de la cadera"],
  [/^hip_l/, "Cadera"],
  [/^upper_leg_rigidity_plate/, "Placa de rigidez del muslo"],
  [/^upper_leg/, "Muslo"],
  [/^leg_/, "Pierna"],
  [/^ankle_/, "Tobillo"],
  [/^foot_/, "Pie"],
  [/^sole_/, "Suela"],
  [/^cable_guide/, "Guía de cables"],
  [/^neck_pitch/, "Inclinación de la cabeza"],
  [/^neck/, "Cuello"],
  [/^yaw_roll_motion/, "Mecanismo de giro de la cabeza"],
  [/^yaw_bearing_surface/, "Superficie de giro de la cabeza"],
  [/^bottom_head_shell/, "Base de la cabeza"],
  [/^top_head_shell/, "Carcasa superior de la cabeza"],
  [/^face_part/, "Cara"],
  [/^eye/, "Ojo"],
  [/^flash_lens/, "Lente del flash"],
  [/^soft_mouth_top/, "Boca (parte blanda)"],
  [/^jaw_soft/, "Mandíbula (parte blanda)"],
  [/^jaw/, "Mandíbula"],
  [/^prt0001/, "Soporte interno de la cabeza"],
];

/** Nombre legible de una pieza del CAD. */
export function partLabel(part: string): string {
  return NAMES.find(([re]) => re.test(part))?.[1] ?? part.replace(/_/g, " ");
}
