import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requerirAdmin } from "./lib/permisos";

export const listar = query({
  args: {},
  handler: async (ctx) => await ctx.db.query("planes").collect(),
});

export const guardar = mutation({
  args: {
    id: v.optional(v.id("planes")),
    nombre: v.string(),
    precio: v.number(),
    clasesPorSemana: v.optional(v.number()),
    activo: v.boolean(),
  },
  handler: async (ctx, { id, ...datos }) => {
    await requerirAdmin(ctx);
    if (!datos.nombre.trim()) throw new ConvexError("El nombre es obligatorio");
    if (datos.precio < 0) throw new ConvexError("El precio no puede ser negativo");
    if (id) await ctx.db.replace("planes", id, datos);
    else await ctx.db.insert("planes", datos);
  },
});

export const eliminar = mutation({
  args: { id: v.id("planes") },
  handler: async (ctx, { id }) => {
    await requerirAdmin(ctx);
    const enUso = await ctx.db
      .query("clientas")
      .filter((q) => q.eq(q.field("planId"), id))
      .first();
    if (enUso) throw new ConvexError("Hay clientas con este plan. Desactivalo en lugar de borrarlo.");
    await ctx.db.delete("planes", id);
  },
});
