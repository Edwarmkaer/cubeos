import { A, Doc, H2, Note, P, Table, Ul } from "@/components/guide/doc";

export const metadata = { title: "Tablero · Guía · CubeOS" };

const toc = [
  { id: "bloques", title: "Bloques" },
  { id: "ampliar", title: "Ampliar un bloque" },
  { id: "organizar", title: "Organizar" },
  { id: "canales-nuevos", title: "Canales nuevos" },
  { id: "monitor", title: "El monitor" },
];

export default function Page() {
  return (
    <Doc slug="tablero" title="Tablero" lead="Los datos de tu placa en bloques que organizas a tu gusto. Se guarda en el proyecto." toc={toc}>
      <H2 id="bloques">Bloques</H2>
      <Table
        head={["Bloque", "Muestra"]}
        rows={[
          ["Monitor", "Cada línea que llega de la placa, con hora. Siempre está: no se puede quitar."],
          ["Modelo", "El modelo 3D del proyecto, girando con roll, pitch y yaw. Solo si el proyecto tiene modelo."],
          ["Valor", "La última lectura de un canal, en grande y con su unidad."],
          ["Gráfica", "Las últimas lecturas de un canal como una línea, con su máximo y mínimo."],
        ]}
      />
      <P>Un proyecto nuevo nace con un bloque Valor por canal declarado, y debajo el Monitor y el Modelo.</P>

      <H2 id="ampliar">Ampliar un bloque</H2>
      <P>
        Clic en un bloque para verlo a pantalla completa. Para volver, el botón «Achicar» de su esquina o la tecla Esc.
      </P>

      <H2 id="organizar">Organizar</H2>
      <P>El botón de la esquina inferior derecha abre el modo edición:</P>
      <Ul>
        <li>Arrastra un bloque para moverlo y tira de su esquina para cambiar su tamaño.</li>
        <li>La × de cada bloque lo quita.</li>
        <li>«+» abre el catálogo: Valor o Gráfica de cualquier canal, y Modelo si lo quitaste.</li>
        <li>«Restablecer» vuelve al tablero con el que nació el proyecto. «Listo» sale del modo edición.</li>
      </Ul>
      <Note>En móvil los bloques se apilan en orden de lectura y no se editan.</Note>

      <H2 id="canales-nuevos">Canales nuevos</H2>
      <P>
        Si llegan canales que el proyecto no declara, el tablero avisa: «Llegaron 2 canales nuevos». <strong>Añadir</strong> los
        guarda en el proyecto y les crea un bloque Valor; «Ahora no» oculta el aviso hasta la próxima vez.
      </P>

      <H2 id="monitor">El monitor</H2>
      <P>
        Muestra el texto tal cual llega, con colores de editor de código. Sus botones: seguir las líneas nuevas, mostrar la hora,
        pausar, limpiar y desconectar. Si no llega nada, te dice por qué; ver <A href="/guia/problemas">Solución de problemas</A>.
      </P>
    </Doc>
  );
}
