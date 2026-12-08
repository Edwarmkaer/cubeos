import { A, C, Doc, H2, Note, P, Steps, Table } from "@/components/guide/doc";

export const metadata = { title: "Primeros pasos · Guía · CubeOS" };

const toc = [
  { id: "cuenta", title: "Crea tu cuenta" },
  { id: "proyecto", title: "Crea un proyecto" },
  { id: "resumen", title: "El resumen" },
];

export default function Page() {
  return (
    <Doc slug="primeros-pasos" title="Primeros pasos" lead="De cero a tu primer proyecto en un par de minutos." toc={toc}>
      <H2 id="cuenta">Crea tu cuenta</H2>
      <P>
        En <A href="/entrar">Entrar</A> creas tu cuenta con un usuario y una contraseña (o con Google, si está activo). Tu cuenta guarda tus proyectos
        para abrirlos desde cualquier navegador.
      </P>

      <H2 id="proyecto">Crea un proyecto</H2>
      <P>
        En <A href="/proyectos">Proyectos</A>, pulsa <strong>Crear proyecto</strong>. El asistente tiene tres pasos:
      </P>
      <Steps
        items={[
          { title: "Punto de partida", body: <>A partir de uno de la <A href="/guia/comunidad">comunidad</A> (trae modelo, canales y armado) o desde cero.</> },
          { title: "Representación", body: <>Solo desde cero: sube tu <C>.glb</C> o elige «Sin modelo». Ver <A href="/guia/modelos">Modelos 3D</A>.</> },
          {
            title: "Datos",
            body: (
              <>
                Nombre, los canales que enviará tu placa (opcional) y la velocidad del puerto. Los atajos como «Temperatura» u
                «Orientación» ponen nombres estándar con su unidad.
              </>
            ),
          },
        ]}
      />
      <Note>
        Si no sabes aún qué canales enviará tu placa, déjalo vacío: CubeOS los detecta al conectar y te ofrece añadirlos.
      </Note>

      <H2 id="resumen">El resumen</H2>
      <P>Cada proyecto abre en su resumen: una lista de pasos con el siguiente destacado.</P>
      <Table
        head={["Paso", "Se completa cuando"]}
        rows={[
          ["Armado", "Has montado todos los pasos (solo si el proyecto trae armado)."],
          ["Código", "Copias o descargas el firmware, o pulsas «Ya lo tengo»."],
          ["Conectar", "Llega la primera lectura válida de tu placa."],
          ["Tablero", "Siempre disponible."],
        ]}
      />
      <P>
        Arriba están las pestañas del proyecto: <strong>Resumen</strong>, <strong>Armado</strong> (si tiene),{" "}
        <strong>Código</strong> y <strong>Tablero</strong>. El menú «…» sirve para renombrarlo o eliminarlo.
      </P>
    </Doc>
  );
}
