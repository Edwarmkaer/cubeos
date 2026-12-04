import { VisorApp } from "@/components/visor/visor-app";
import { requireLiveSection } from "@/lib/sections";

export default function VisorPage() {
  requireLiveSection();
  return <VisorApp />;
}
