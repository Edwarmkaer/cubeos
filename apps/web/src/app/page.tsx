import { LandingHero } from "@/components/landing-hero";

export default function HomePage() {
  return (
    <main className="relative isolate flex min-h-dvh shrink-0 flex-col overflow-x-clip bg-well">
      <section className="relative z-10 flex min-h-dvh w-full items-center">
        <LandingHero />
      </section>
    </main>
  );
}
