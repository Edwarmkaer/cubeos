import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { KitDetail } from "@/components/kits/kit-views";
import { KITS, kitBySlug } from "@/lib/kits";

export const dynamicParams = false;
export const generateStaticParams = () => KITS.map((k) => ({ slug: k.slug }));

export async function generateMetadata({ params }: PageProps<"/proyectos/[slug]">) {
  const kit = kitBySlug((await params).slug);
  return { title: `${kit?.name ?? "Kit"} · CubeOS`, description: kit?.summary };
}

export default async function KitPage({ params }: PageProps<"/proyectos/[slug]">) {
  const kit = kitBySlug((await params).slug);
  if (!kit) notFound();
  return (
    <AppShell>
      <KitDetail kit={kit} />
    </AppShell>
  );
}
