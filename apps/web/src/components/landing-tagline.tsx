"use client";

import { useEffect, useRef } from "react";

import { floorText } from "@/components/landing-footprints";
import { useStageActor } from "@/components/robot-stage";
import { floorPlane } from "@/lib/floor-plane";
import type { Actor } from "@/lib/robots/stage";

// Con un robot en escena la palabra lo nombra; con la escena vacía rota entre el resto.
const ACTOR_WORD: Record<Actor, string> = { hexapod: "robot", drone: "dron" };
const IDLE_WORDS = ["proyecto", "CanSat", "CubeSat"];
const PREFIX = "Mira lo que siente";

const HOLD_SECONDS = 2.8; // tiempo que cada palabra se queda con la escena vacía
const OUT_SECONDS = 0.45; // la palabra se deshace en el tramado
const IN_SECONDS = 0.7; // la siguiente se arma desde el tramado
const ENTER_SECONDS = 1.1; // entrada de toda la frase al quitarse la carga
const FALLBACK_SECONDS = 1.5; // sin suelo dibujado tras la carga, vuelve el logo de texto

const PREFIX_LEVEL = 0.72; // "Mira lo que siente tu" más tenue; la palabra a pleno
// Misma inclinación que el suelo PixelBlast del hero (landing-hero.tsx, tiltX).
export const FLOOR_TILT = 58;
const MASK_SCALE = 0.5; // las máscaras van a media resolución: el tramado oculta el suavizado
const LOGO_HEIGHT = 0.8; // altura proyectada del logo respecto al enlace original
const LOGO_MAX_WIDTH = 0.4; // fracción del ancho de la pantalla

/**
 * Frase y logo del inicio dibujados por el propio suelo PixelBlast: aquí solo se pintan máscaras en
 * escala de gris (ver `floorText`) y el shader las convierte en píxeles con su tramado de Bayer. Así
 * la frase está en la misma superficie: las pisadas la iluminan en vez de borrarla.
 */
export function LandingTagline({ ready }: { ready: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const readyRef = useRef(ready);
  useEffect(() => {
    readyRef.current = ready;
  }, [ready]);
  const actor = useStageActor();
  const actorRef = useRef<Actor | null>(actor);
  useEffect(() => {
    actorRef.current = actor;
  }, [actor]);

  useEffect(() => {
    const el = host.current;
    const hero = el?.parentElement;
    if (!el || !hero) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const floor = document.createElement("canvas");
    const fctx = floor.getContext("2d");
    if (!fctx) return;

    // Región del plano que cubre la máscara, en fracciones de la pantalla (y hacia abajo): la que ven
    // las cuatro esquinas. Va más allá de [0, 1] porque arriba el plano se aleja (más en móvil).
    const RECT: [number, number, number, number] = [0, 0, 1, 1];
    let family = "sans-serif";
    let scale = 1;
    let W = 1;
    let H = 1;
    let plane = floorPlane(1, 1, FLOOR_TILT);
    // Del plano (px CSS) al lienzo de la máscara.
    const cx = (x: number) => (x - RECT[0] * W) * scale;
    const cy = (y: number) => (y - RECT[1] * H) * scale;

    const size = () => {
      const rect = hero.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      scale = dpr * MASK_SCALE;
      plane = floorPlane(W, H, FLOOR_TILT);
      const corners = [plane.toPlane(0, 0), plane.toPlane(W, 0), plane.toPlane(0, H), plane.toPlane(W, H)];
      const x0 = Math.min(...corners.map((c) => c.x)) / W - 0.02;
      const x1 = Math.max(...corners.map((c) => c.x)) / W + 0.02;
      const y0 = Math.min(...corners.map((c) => c.y)) / H - 0.02;
      const y1 = Math.max(...corners.map((c) => c.y)) / H + 0.02;
      RECT.splice(0, 4, x0, y0, x1 - x0, y1 - y0);
      floor.width = Math.round(W * RECT[2] * scale);
      floor.height = Math.round(H * RECT[3] * scale);
      family = getComputedStyle(el).fontFamily;
    };

    // Logo: en el mismo plano que la frase, colocado para que su proyección caiga sobre el enlace de la
    // cabecera (arriba a la izquierda). Ahí la perspectiva inclina las verticales hacia el centro y
    // parece cursiva: se compensa inclinándolo al revés en el plano, así queda derecho y conserva el
    // escorzo y el tramado del suelo. Canal verde: no se desvanece en la esquina.
    const drawLogo = (level: number) => {
      const link = document.querySelector<HTMLElement>("[data-floor-logo]");
      if (!link) return;
      const style = getComputedStyle(link);
      const box = link.getBoundingClientRect();
      const origin = hero.getBoundingClientRect();
      const text = link.textContent ?? "";
      const px = parseFloat(style.fontSize);
      fctx.font = `${style.fontWeight} ${px}px ${style.fontFamily}`;
      fctx.letterSpacing = `${parseFloat(style.letterSpacing) || 0}px`;
      const m = fctx.measureText(text);
      const left = box.left - origin.left;
      const baseline = box.top - origin.top + (box.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      const a = plane.toPlane(left, baseline);
      // Escala por la altura: en esa zona el suelo se aplasta mucho en vertical, así que se agranda la
      // letra en el plano hasta que su altura proyectada sea LOGO_HEIGHT de la original.
      const cap = m.actualBoundingBoxAscent || px * 0.7;
      const up = plane.toPlane(left, baseline - cap);
      let k = (Math.abs(a.y - up.y) / cap) * LOGO_HEIGHT;
      // En pantallas angostas eso lo haría enorme: su ancho proyectado no pasa de LOGO_MAX_WIDTH.
      const projected = plane.toScreen(a.x + m.width * k, a.y).x - left;
      if (projected > W * LOGO_MAX_WIDTH) k *= (W * LOGO_MAX_WIDTH) / projected;
      fctx.font = `${style.fontWeight} ${px * k * scale}px ${style.fontFamily}`;
      fctx.letterSpacing = `${(parseFloat(style.letterSpacing) || 0) * k * scale}px`;
      fctx.textAlign = "left";
      fctx.textBaseline = "alphabetic";
      // Inclinación que endereza las verticales: se mide en el centro del logo (pantalla), donde la
      // vertical que sube desde la línea base cae en el plano con un corrimiento en x.
      const mid = plane.toScreen(a.x + (m.width * k) / 2, a.y);
      const lo = plane.toPlane(mid.x, mid.y);
      const hi = plane.toPlane(mid.x, mid.y - cap * LOGO_HEIGHT);
      const shear = (hi.x - lo.x) / (hi.y - lo.y || -1);
      const g = Math.round(Math.min(1, Math.max(0, level)) * 255);
      fctx.fillStyle = `rgb(0, ${g}, 0)`;
      fctx.save();
      fctx.translate(cx(a.x), cy(a.y));
      fctx.transform(1, 0, shear, 1, 0, 0);
      fctx.fillText(text, 0, 0);
      fctx.restore();
      fctx.letterSpacing = "0px";
    };

    // Frase: centrada en el plano del suelo (canal rojo); el shader la proyecta con la perspectiva.
    const drawPhrase = (shown: number, word: string, wordShown: number) => {
      fctx.fillStyle = "#000";
      fctx.fillRect(0, 0, floor.width, floor.height);
      if (shown <= 0) return;
      drawLogo(shown);
      const css = Math.min(120, Math.max(48, W * 0.07));
      const px = css * scale;
      fctx.font = `600 ${px}px ${family}`;
      fctx.textBaseline = "alphabetic";
      const gap = px * 0.95;
      const midX = cx(W / 2);
      const top = cy(H / 2) - gap / 2 + px * 0.35;
      const level = (v: number) => `rgb(${Math.round(Math.min(1, Math.max(0, v)) * 255)}, 0, 0)`;
      fctx.textAlign = "center";
      fctx.fillStyle = level(PREFIX_LEVEL * shown);
      fctx.fillText(PREFIX, midX, top);
      // Segunda línea: "tu" + palabra, centradas juntas.
      const tu = "tu ";
      const tuW = fctx.measureText(tu).width;
      const wordW = fctx.measureText(word).width;
      const x0 = midX - (tuW + wordW) / 2;
      fctx.textAlign = "left";
      fctx.fillText(tu, x0, top + gap);
      fctx.fillStyle = level(shown * wordShown);
      fctx.fillText(word, x0 + tuW, top + gap);
    };

    const publish = () => {
      floorText.floor = floor;
      floorText.rect = RECT;
      floorText.version += 1;
      floorText.wake?.();
    };

    // Estado de la animación.
    let word = IDLE_WORDS[0];
    let idleIndex = 0;
    let phase: "hold" | "out" | "in" = "hold";
    let phaseTime = 0;
    let wordShown = 1;
    let shown = 0;
    let last = performance.now();
    let drawn = "";
    let raf = 0;
    let alive = true;
    let readyFor = 0;

    const frame = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const target = readyRef.current ? 1 : 0;
      shown = reduce ? target : Math.max(0, Math.min(1, shown + (target ? dt / ENTER_SECONDS : -1)));

      const actorWord = actorRef.current ? ACTOR_WORD[actorRef.current] : null;
      phaseTime += dt;
      const due = actorWord ? word !== actorWord : phaseTime > HOLD_SECONDS || !IDLE_WORDS.includes(word);
      if (phase === "hold" && due && shown >= 1) {
        phase = "out";
        phaseTime = 0;
      } else if (phase === "out") {
        wordShown = reduce ? 0 : 1 - phaseTime / OUT_SECONDS;
        if (wordShown <= 0) {
          wordShown = 0;
          if (actorWord) word = actorWord;
          else {
            idleIndex = (idleIndex + 1) % IDLE_WORDS.length;
            word = IDLE_WORDS[idleIndex];
          }
          phase = "in";
          phaseTime = 0;
        }
      } else if (phase === "in") {
        wordShown = reduce ? 1 : Math.min(1, phaseTime / IN_SECONDS);
        if (wordShown >= 1) {
          phase = "hold";
          phaseTime = 0;
        }
      }

      // Solo se vuelve a pintar (y subir la textura) cuando algo cambió.
      const key = `${shown.toFixed(3)}|${word}|${wordShown.toFixed(3)}`;
      if (key !== drawn) {
        drawn = key;
        drawPhrase(shown, word, wordShown);
        publish();
      }
      // El logo del DOM es transparente: el suelo lo pinta. Solo reaparece si, ya sin carga, el suelo
      // no llegó a dibujar las máscaras (sin WebGL); durante la carga no se ve nada detrás.
      if (readyRef.current) readyFor += dt;
      const on = floorText.rendered ? "on" : readyFor > FALLBACK_SECONDS ? "off" : "wait";
      if (document.documentElement.dataset.floorText !== on) document.documentElement.dataset.floorText = on;
      raf = requestAnimationFrame(frame);
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        size();
        drawn = "";
      }, 120);
    };

    document.fonts.ready.then(() => {
      if (!alive) return;
      size();
      raf = requestAnimationFrame(frame);
    });
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      delete document.documentElement.dataset.floorText;
      floorText.floor = null;
      floorText.version += 1;
      floorText.rendered = false;
    };
  }, []);

  return (
    <div ref={host} className="sr-only font-display">
      <h1>CubeOS: mira lo que siente tu proyecto, robot, dron, CanSat o CubeSat</h1>
    </div>
  );
}
