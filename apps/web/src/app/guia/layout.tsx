import { GuideSidebar } from "@/components/guide/guide-sidebar";

/** Guía en formato docs: índice a la izquierda, página en el centro y «En esta página» a la derecha. */
export default function GuideLayout({ children }: LayoutProps<"/guia">) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 pt-6 pb-36 md:px-10 md:pt-10 lg:flex-row lg:gap-12 lg:px-14 lg:pt-14">
        <GuideSidebar />
        <div className="flex min-w-0 flex-1 gap-12">{children}</div>
      </div>
    </div>
  );
}
