import type { Metadata } from "next";

import { A, Doc, H2, Note, P, Steps, Ul } from "@/components/guide/doc";

export const metadata: Metadata = {
  title: "Guía · CubeOS",
  description: "Cómo usar CubeOS: crea un proyecto, ármalo, escribe el código de tu placa, conéctala y mira sus datos.",
};

const toc = [
  { id: "que-es", title: "Qué es CubeOS" },
  { id: "flujo", title: "El flujo" },
  { id: "requisitos", title: "Requisitos" },
  { id: "privacidad", title: "Tus datos" },
  { id: "creditos", title: "Créditos" },
];

export default function GuidePage() {
  return (
    <Doc slug="" title="Introducción" lead="CubeOS es una plataforma web para administrar proyectos de electrónica, conectar placas por USB y visualizar su telemetría en dashboards." toc={toc}>
      <H2 id="que-es">Qué es CubeOS</H2>
      <P>
        Reúne en un solo sitio el camino completo de un proyecto de electrónica con telemetría: su modelo 3D, el armado paso a
        paso, el código que corre en la placa y un tablero con sus datos en vivo.
      </P>

      <H2 id="flujo">El flujo</H2>
      <Steps
        items={[
          { title: "Crea un proyecto", body: <>A partir de uno de la <A href="/guia/comunidad">comunidad</A> o desde cero, con o sin <A href="/guia/modelos">modelo 3D</A>. Ver <A href="/guia/primeros-pasos">Primeros pasos</A>.</> },
          { title: "Ármalo", body: <>Los proyectos de la comunidad traen su armado guiado: pieza a pieza, con el modelo 3D.</> },
          { title: "Escribe el código", body: <>Una línea JSON por lectura. CubeOS te genera el <A href="/guia/firmware">firmware de ejemplo</A> con tus canales.</> },
          { title: "Conecta la placa", body: <>Por USB desde Chrome o Edge. Ver <A href="/guia/conectar">Conectar por USB</A>.</> },
          { title: "Mira tus datos", body: <>En el <A href="/guia/tablero">tablero</A> del proyecto: monitor, valores, gráficas y el modelo moviéndose.</> },
        ]}
      />

      <H2 id="requisitos">Requisitos</H2>
      <Ul>
        <li>Una cuenta (usuario y contraseña) para guardar tus proyectos.</li>
        <li>Chrome o Edge de escritorio para conectar la placa: usan Web Serial. El resto de CubeOS funciona en cualquier navegador moderno.</li>
        <li>Una placa que escriba texto por su puerto serie: Arduino, ESP32, Raspberry Pi Pico y similares.</li>
      </Ul>

      <H2 id="privacidad">Tus datos</H2>
      <P>
        En tu cuenta se guarda el proyecto: nombre, canales, modelo, tablero y progreso. La telemetría no: las lecturas de tu
        placa se quedan en tu navegador y desaparecen al cerrar la pestaña.
      </P>
      <Note>CubeOS solo anota cuándo llegó la primera lectura y la última vez que estuvo en vivo, para mostrarlo en el resumen.</Note>

      <H2 id="creditos">Créditos</H2>
      <P>
        Proyecto personal de Edwar, de código abierto en <A href="https://github.com/Edwarmkaer/cubeos">GitHub</A>.
      </P>
      <Ul>
        <li>
          Microduck: CAD de <A href="https://github.com/pollen-robotics/microduck_rl">Pollen Robotics</A> (Apache-2.0).
        </li>
        <li>
          Crazyflie: modelo de <A href="https://github.com/bitcraze/crazyflie-simulation">Bitcraze AB</A> (MIT).
        </li>
        <li>
          Hexápodo: basado en <A href="https://sketchfab.com/3d-models/awarehexapod-15635645d90d4a4da2b8ba3d4e30d89e">“AwareHexapod”</A> de{" "}
          <A href="https://sketchfab.com/Pebegou">Pedro B. Goulart</A>, con licencia <A href="http://creativecommons.org/licenses/by/4.0/">CC BY 4.0</A>.
        </li>
        <li>Fondo PixelBlast de React Bits; navegación y carga basadas en componentes de 21st.dev.</li>
      </Ul>
    </Doc>
  );
}
