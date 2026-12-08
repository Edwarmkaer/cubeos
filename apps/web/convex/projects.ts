import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";

import { initialBoard } from "../src/lib/visor/layout";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { vBoard, vChannel, vConnection, vModel } from "./schema";

const NAME_MAX = 60;
const CHANNELS_MAX = 32;

async function requireUser(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new ConvexError("Inicia sesión para continuar");
  return userId;
}

/** El proyecto si es del usuario; si no existe o es de otro, null (no se distingue). */
async function ownProject(ctx: QueryCtx | MutationCtx, id: Id<"projects">) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) return null;
  const project = await ctx.db.get(id);
  return project && project.ownerId === userId ? project : null;
}

function cleanName(name: string) {
  const clean = name.trim().replace(/\s+/g, " ").slice(0, NAME_MAX);
  if (!clean) throw new ConvexError("El proyecto necesita un nombre");
  return clean;
}

function cleanChannels(channels: { key: string; label: string; unit: string; digits: number }[]) {
  const seen = new Set<string>();
  const out = [];
  for (const c of channels.slice(0, CHANNELS_MAX)) {
    const key = c.key.trim();
    if (!/^[A-Za-z_][\w.-]{0,39}$/.test(key) || seen.has(key)) continue;
    seen.add(key);
    out.push({ key, label: c.label.trim().slice(0, 40) || key, unit: c.unit.trim().slice(0, 12), digits: Math.min(Math.max(Math.round(c.digits), 0), 6) });
  }
  return out;
}

/** Mis proyectos, el más reciente primero. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    return await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .order("desc")
      .collect();
  },
});

export const get = query({
  args: { id: v.id("projects") },
  handler: (ctx, { id }) => ownProject(ctx, id),
});

export const create = mutation({
  args: { name: v.string(), model: vModel, channels: v.array(vChannel), connection: vConnection },
  handler: async (ctx, args) => {
    const ownerId = await requireUser(ctx);
    const channels = cleanChannels(args.channels);
    return await ctx.db.insert("projects", {
      ownerId,
      name: cleanName(args.name),
      model: args.model,
      channels,
      connection: { protocol: args.connection.protocol, baudRate: Math.round(args.connection.baudRate) },
      board: initialBoard({ hasModel: args.model.kind !== "none", channels: channels.map((c) => c.key) }),
      assemblyDone: [],
      codeDone: false,
      updatedAt: Date.now(),
    });
  },
});

export const rename = mutation({
  args: { id: v.id("projects"), name: v.string() },
  handler: async (ctx, { id, name }) => {
    const project = await ownProject(ctx, id);
    if (!project) throw new ConvexError("Proyecto no encontrado");
    await ctx.db.patch(id, { name: cleanName(name), updatedAt: Date.now() });
  },
});

export const setCodeDone = mutation({
  args: { id: v.id("projects"), done: v.boolean() },
  handler: async (ctx, { id, done }) => {
    const project = await ownProject(ctx, id);
    if (!project) throw new ConvexError("Proyecto no encontrado");
    await ctx.db.patch(id, { codeDone: done, updatedAt: Date.now() });
  },
});

export const saveBoard = mutation({
  args: { id: v.id("projects"), board: vBoard },
  handler: async (ctx, { id, board }) => {
    const project = await ownProject(ctx, id);
    if (!project) throw new ConvexError("Proyecto no encontrado");
    await ctx.db.patch(id, { board, updatedAt: Date.now() });
  },
});

export const remove = mutation({
  args: { id: v.id("projects") },
  handler: async (ctx, { id }) => {
    const project = await ownProject(ctx, id);
    if (!project) throw new ConvexError("Proyecto no encontrado");
    if (project.model.kind === "upload") await ctx.storage.delete(project.model.storageId);
    await ctx.db.delete(id);
  },
});

/** Canales que llegaron por la conexión y el usuario decidió guardar en el proyecto. */
export const addChannels = mutation({
  args: { id: v.id("projects"), channels: v.array(vChannel) },
  handler: async (ctx, { id, channels }) => {
    const project = await ownProject(ctx, id);
    if (!project) throw new ConvexError("Proyecto no encontrado");
    const merged = cleanChannels([...project.channels, ...channels]);
    await ctx.db.patch(id, { channels: merged, updatedAt: Date.now() });
  },
});

/** Hay datos en vivo: la primera lectura completa el paso «Conectar»; la última alimenta el resumen. */
export const markLive = mutation({
  args: { id: v.id("projects") },
  handler: async (ctx, { id }) => {
    const project = await ownProject(ctx, id);
    if (!project) return;
    const now = Date.now();
    await ctx.db.patch(id, { firstReadingAt: project.firstReadingAt ?? now, lastLiveAt: now });
  },
});
