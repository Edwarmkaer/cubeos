import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { vGithubProfile } from "@convex-dev/auth/methods/github/server";
import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";

import { internalMutation, mutation, query } from "./_generated/server";

// Un usuario nuevo por cada cuenta nueva (sin enlazar cuentas por email: CubeOS no lo necesita).

export const createUserGithub = internalMutation({
  args: { method: v.object({ name: v.literal("github"), profile: vGithubProfile }) },
  returns: v.id("users"),
  handler: (ctx, { method: { profile } }) =>
    ctx.db.insert("users", { name: profile.name ?? profile.login, email: profile.email, image: profile.avatarUrl, role: "user" }),
});

export const createUserGoogle = internalMutation({
  args: { method: v.object({ name: v.literal("google"), profile: vGoogleProfile }) },
  returns: v.id("users"),
  handler: (ctx, { method: { profile } }) =>
    ctx.db.insert("users", { name: profile.name, email: profile.email, image: profile.picture, role: "user" }),
});

export const createUserPassword = internalMutation({
  args: { method: v.object({ name: v.literal("usernamePassword"), profile: v.object({}) }) },
  returns: v.id("users"),
  handler: (ctx) => ctx.db.insert("users", { role: "user" }),
});

/** El usuario con sesión, o null. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    return user && { _id: user._id, name: user.name ?? null, image: user.image ?? null };
  },
});

/** Con usuario y contraseña no hay perfil: el nombre se guarda después del registro. */
export const setName = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Sin sesión");
    const clean = name.trim().slice(0, 60);
    if (clean) await ctx.db.patch(userId, { name: clean });
  },
});
