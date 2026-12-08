import { DroneCameo } from "@/components/drone-cameo";
import { LandingHero } from "@/components/landing-hero";
import { RobotHint } from "@/components/robot-hint";

export default function HomePage() {
  return (
    <>
      <main className="relative isolate flex min-h-dvh shrink-0 flex-col overflow-x-clip bg-well">
        <section className="relative z-10 flex min-h-dvh w-full items-center">
          <LandingHero />
        </section>
      </main>
      {/* Los robots 3D son solo de la portada: fuera de ella no se montan. */}
      <DroneCameo />
      <RobotHint />
    </>
  );
}
