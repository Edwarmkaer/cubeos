import { A, C, Doc, H2, P, Ul } from "@/components/guide/doc";

export const metadata = { title: "Solución de problemas · Guía · CubeOS" };

const toc = [
  { id: "no-aparece", title: "El puerto no aparece" },
  { id: "no-abre", title: "El puerto no abre" },
  { id: "esperando", title: "Se queda esperando datos" },
  { id: "lineas", title: "Llegan líneas pero no datos" },
  { id: "nombres", title: "Los canales se llaman c1, c2…" },
  { id: "modelo", title: "El modelo no gira o no carga" },
];

export default function Page() {
  return (
    <Doc slug="problemas" title="Solución de problemas" lead="Lo que suele fallar al conectar una placa y cómo arreglarlo." toc={toc}>
      <H2 id="no-aparece">El puerto no aparece</H2>
      <Ul>
        <li>Prueba otro cable: muchos cables USB solo cargan y no llevan datos.</li>
        <li>Instala el driver del chip USB de tu placa (CH340 o CP210x en muchas copias de Arduino y ESP32).</li>
        <li>En Linux, tu usuario debe estar en el grupo <C>dialout</C> (o <C>uucp</C>). Cierra sesión tras añadirlo.</li>
      </Ul>

      <H2 id="no-abre">El puerto no abre</H2>
      <P>
        Otro programa lo tiene abierto: el monitor serie del IDE de Arduino, PlatformIO, Thonny u otra pestaña de CubeOS. Ciérralo
        y vuelve a conectar.
      </P>

      <H2 id="esperando">Se queda esperando datos</H2>
      <Ul>
        <li>La velocidad no coincide: la de <C>Serial.begin</C> debe ser la del proyecto.</li>
        <li>La placa no termina las líneas: usa <C>println</C>, no <C>print</C>, al final de cada lectura.</li>
        <li>Algunas placas se reinician al abrir el puerto: espera un par de segundos.</li>
      </Ul>

      <H2 id="lineas">Llegan líneas pero no datos</H2>
      <P>
        El Monitor muestra texto pero el tablero no cambia: las líneas no traen números en un formato que CubeOS entienda. Pega
        una en «Probar formato», en la pestaña Código, o repasa el <A href="/guia/formato">formato de datos</A>.
      </P>

      <H2 id="nombres">Los canales se llaman c1, c2…</H2>
      <P>
        Envías CSV sin cabecera. Imprime una vez una línea con los nombres (<C>temperature,humidity</C>) o pasa a JSON.
      </P>

      <H2 id="modelo">El modelo no gira o no carga</H2>
      <Ul>
        <li>Para girar necesita los tres canales: <C>roll</C>, <C>pitch</C> y <C>yaw</C>, en grados.</li>
        <li>Si ves un cubo en lugar del modelo, el navegador no tiene WebGL activo o el archivo no se pudo leer.</li>
        <li>Si tarda mucho, el modelo pesa demasiado: ver <A href="/guia/modelos">Modelos 3D</A>.</li>
      </Ul>
    </Doc>
  );
}
