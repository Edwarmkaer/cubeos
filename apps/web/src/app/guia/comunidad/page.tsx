import { A, Doc, H2, P, Table, Ul } from "@/components/guide/doc";
import { KITS } from "@/lib/kits";

export const metadata = { title: "Proyectos de la comunidad · Guía · CubeOS" };

const toc = [
  { id: "que-son", title: "Qué son" },
  { id: "catalogo", title: "Catálogo" },
  { id: "armado", title: "El armado" },
];

export default function Page() {
  return (
    <Doc slug="comunidad" title="Proyectos de la comunidad" lead="Proyectos publicados para empezar sin partir de cero, algunos con su armado paso a paso." toc={toc}>
      <H2 id="que-son">Qué son</H2>
      <P>
        Son proyectos publicados en <A href="/proyectos">Proyectos</A>: su modelo 3D, los canales que envían y, en algunos, el armado
        guiado. Al crear el tuyo a partir de uno, todo eso viene puesto.
      </P>

      <H2 id="catalogo">Catálogo</H2>
      <Table
        head={["Proyecto", "Nivel", "Armado", "Canales"]}
        rows={KITS.map((k) => [
          <A key={k.slug} href={`/proyectos/${k.slug}`}>
            {k.name}
          </A>,
          k.difficulty,
          k.steps ? `${k.steps} pasos` : "—",
          <span key="c" className="font-mono text-xs">
            {k.channels.map((c) => c.key).join(", ")}
          </span>,
        ])}
      />

      <H2 id="armado">El armado</H2>
      <P>
        Puedes verlo sin cuenta en la ficha del proyecto. Dentro de un proyecto, en la pestaña <strong>Armado</strong>, tu progreso se
        guarda y aparece en el resumen.
      </P>
      <Ul>
        <li>Cada paso trae instrucciones y la lista de piezas; la pieza que entra llega volando con contorno blanco.</li>
        <li>Lo que falta se ve como un fantasma lavanda (puedes ocultarlo con el botón del modelo).</li>
        <li>Clic en una pieza montada para ver su nombre y en qué paso entra.</li>
        <li>Los botones de abajo: paso anterior, siguiente, «Armar solo» y «Desarmar».</li>
      </Ul>
    </Doc>
  );
}
