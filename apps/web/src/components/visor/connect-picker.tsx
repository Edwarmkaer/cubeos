"use client";

import { Bluetooth, Usb, Wifi } from "lucide-react";
import { motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";

import { serialSupported } from "@/lib/telemetry/serial";
import { useTelemetryStore } from "@/lib/telemetry/store";
import { cn } from "@/lib/utils";

const PROTOCOLS = [
  { id: "usb", name: "USB", icon: Usb },
  { id: "ble", name: "Bluetooth", icon: Bluetooth },
  { id: "wifi", name: "Wi-Fi", icon: Wifi },
] as const;
type ProtocolId = (typeof PROTOCOLS)[number]["id"];

function useSerialSupported() {
  return useSyncExternalStore(() => () => {}, serialSupported, () => true);
}

/** Sin conexión: solo se elige el protocolo. USB conecta al momento; el resto llegará después. */
export function ConnectPicker() {
  const status = useTelemetryStore((s) => s.status);
  const error = useTelemetryStore((s) => s.error);
  const connect = useTelemetryStore((s) => s.connect);
  const usb = useSerialSupported();
  const connecting = status === "connecting";
  const [pointed, setPointed] = useState<ProtocolId>("usb");

  return (
    // data-connect: mientras se elige conexión, el bloque oculta su título (ver visor-app).
    <div data-connect="" className="grid h-full place-items-center overflow-x-hidden overflow-y-auto py-4">
      <div className="flex flex-col items-center text-center">
        <p className="text-xl font-medium">{connecting ? "Conectando…" : "Conecta tu proyecto"}</p>
        <div
          role="radiogroup"
          aria-label="Protocolo"
          className="mt-6 flex rounded-full bg-foreground/[0.04] p-1"
          onMouseLeave={() => setPointed("usb")}
        >
          {PROTOCOLS.map(({ id, name, icon: Icon }) => {
            const ready = id === "usb" && usb;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={pointed === id}
                aria-disabled={!ready || connecting}
                title={id === "usb" ? (usb ? undefined : "Necesita Chrome o Edge de escritorio") : "Pronto"}
                onMouseEnter={() => setPointed(id)}
                onFocus={() => setPointed(id)}
                onClick={() => ready && !connecting && void connect("serial")}
                className={cn(
                  "relative flex h-9 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-sm font-medium outline-none transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-ring/40",
                  ready ? "text-foreground" : "cursor-not-allowed text-muted-foreground/60",
                )}
              >
                {pointed === id && (
                  <motion.span
                    layoutId="connect-pill"
                    className="absolute inset-0 rounded-full bg-foreground/[0.08]"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <Icon className="relative size-4" strokeWidth={1.75} />
                <span className="relative">{name}</span>
              </button>
            );
          })}
        </div>
        {error && <p className="mt-3 max-w-xs text-xs text-destructive">{error}</p>}
      </div>
    </div>
  );
}
