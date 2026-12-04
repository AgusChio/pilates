import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { obtenerConfig, requerirAdmin } from "./lib/permisos";

export const obtener = query({
  args: {},
  handler: async (ctx) => await obtenerConfig(ctx),
});

export const guardar = mutation({
  args: {
    nombreEstudio: v.string(),
    horasMinCancelacion: v.number(),
    diasAnticipacion: v.number(),
    diasAvisoVencimiento: v.number(),
    diasGracia: v.number(),
  },
  handler: async (ctx, args) => {
    await requerirAdmin(ctx);
    const actual = await ctx.db.query("config").first();
    if (actual) await ctx.db.patch("config", actual._id, args);
    else await ctx.db.insert("config", args);
  },
});
