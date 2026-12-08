import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { KitAssembly } from "@/components/kits/kit-views";
import { KITS, kitBySlug } from "@/lib/kits";

export const dynamicParams = false;
export const generateStaticParams = () => KITS.filter((k) => k.steps > 0).map((k) => ({ slug: k.slug }));

export async function generateMetadata({ params }: PageProps<"/proyectos/[slug]/armado">) {
  return { title: `Armado de ${kitBySlug((await params).slug)?.name ?? "kit"} · CubeOS` };
}

export default async function KitArmadoPage({ params }: PageProps<"/proyectos/[slug]/armado">) {
  const kit = kitBySlug((await params).slug);
  if (!kit || !kit.steps) notFound();
  return (
    <AppShell>
      <KitAssembly kit={kit} />
    </AppShell>
  );
}
