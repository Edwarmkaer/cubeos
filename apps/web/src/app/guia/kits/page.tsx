import { A, Doc, H2, P, Table, Ul } from "@/components/guide/doc";
import { KITS } from "@/lib/kits";

export const metadata = { title: "Kits y armado · Guía · CubeOS" };

const toc = [
  { id: "kits", title: "Qué es un kit" },
  { id: "catalogo", title: "Catálogo" },
  { id: "armado", title: "El armado" },
];

export default function Page() {
  return (
    <Doc slug="kits" title="Kits y armado" lead="Proyectos modelo listos para empezar, con su armado paso a paso." toc={toc}>
      <H2 id="kits">Qué es un kit</H2>
      <P>
        Un kit es un proyecto publicado por CubeOS: su modelo 3D, los canales que envía y, en algunos, el armado guiado. Al crear
        un proyecto desde un kit, todo eso viene puesto.
      </P>

      <H2 id="catalogo">Catálogo</H2>
      <Table
        head={["Kit", "Nivel", "Armado", "Canales"]}
        rows={KITS.map((k) => [
          <A key={k.slug} href={`/kits/${k.slug}`}>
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
        Puedes verlo sin cuenta en la ficha del kit. Dentro de un proyecto, en la pestaña <strong>Armado</strong>, tu progreso se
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
