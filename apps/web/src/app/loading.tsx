import { CubeLoader } from "@/components/cube-loader";

/** Carga entre páginas: el cubo de puntos mientras llega la siguiente vista. */
export default function Loading() {
  return (
    <div className="grid min-h-0 flex-1 place-items-center bg-well text-[#b497cf]">
      <CubeLoader />
    </div>
  );
}
