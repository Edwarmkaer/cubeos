import type { Metadata } from "next";
import { Barlow, Big_Shoulders, Geist_Mono } from "next/font/google";

import { DroneCameo } from "@/components/drone-cameo";
import { RobotHint } from "@/components/robot-hint";
import { SiteHeader } from "@/components/site-header";

import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";

const display = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
});

const sans = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CubeOS",
  description:
    "Estación de tierra en el navegador: conecta tu placa, lee su telemetría y arma tu modelo 3D paso a paso.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${display.variable} ${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex h-full flex-col bg-background font-sans text-foreground">
        <SiteHeader />
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <DroneCameo />
        <RobotHint />
      </body>
    </html>
  );
}
