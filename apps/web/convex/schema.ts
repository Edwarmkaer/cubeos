import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/** Formato del tablero: el mismo de src/lib/visor/layout.ts. */
export const vBlock = v.object({
  id: v.string(),
  kind: v.union(v.literal("monitor"), v.literal("model"), v.literal("value"), v.literal("chart")),
  channel: v.optional(v.string()),
});
export const vCell = v.object({ i: v.string(), x: v.number(), y: v.number(), w: v.number(), h: v.number() });
export const vBoard = v.object({ blocks: v.array(vBlock), layout: v.array(vCell) });

export const vChannel = v.object({ key: v.string(), label: v.string(), unit: v.string(), digits: v.number() });

/** Representación 3D. En la fase 1 solo existe «sin modelo»; kits, subidas y placas llegan en la fase 3. */
export const vModel = v.union(
  v.object({ kind: v.literal("none") }),
  v.object({ kind: v.literal("kit"), kitSlug: v.string() }),
  v.object({ kind: v.literal("upload"), storageId: v.id("_storage") }),
  v.object({ kind: v.literal("library"), boardSlug: v.string() }),
);

export const vConnection = v.object({ protocol: v.union(v.literal("usb"), v.literal("ble")), baudRate: v.number() });

export default defineSchema({
  users: defineTable({
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    image: v.optional(v.string()),
    role: v.optional(v.union(v.literal("user"), v.literal("admin"))),
  }),
  projects: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    model: vModel,
    channels: v.array(vChannel),
    connection: vConnection,
    board: vBoard,
    assemblyDone: v.array(v.string()),
    codeDone: v.boolean(),
    firstReadingAt: v.optional(v.number()),
    lastLiveAt: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_owner", ["ownerId", "updatedAt"]),
});
