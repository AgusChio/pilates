import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requerirAdmin, requerirClienta } from "./lib/permisos";
import { vMetodoPago } from "./schema";
import { hoy } from "./lib/fechas";

async function recalcularVencimiento(ctx: MutationCtx, clientaId: Id<"clientas">) {
  const pagos = await ctx.db
    .query("pagos")
    .withIndex("by_clienta", (q) => q.eq("clientaId", clientaId))
    .collect();
  const ultimo = pagos.reduce<(typeof pagos)[number] | null>(
    (max, p) => (!max || p.hasta > max.hasta ? p : max),
    null,
  );
  await ctx.db.patch("clientas", clientaId, {
    vencimiento: ultimo?.hasta,
    planId: ultimo?.planId,
  });
}

export const registrar = mutation({
  args: {
    clientaId: v.id("clientas"),
    planId: v.optional(v.id("planes")),
    monto: v.number(),
    fechaPago: v.string(),
    desde: v.string(),
    hasta: v.string(),
    metodo: vMetodoPago,
    nota: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requerirAdmin(ctx);
    if (args.hasta < args.desde) throw new ConvexError("La fecha 'hasta' es anterior a 'desde'");
    if (args.monto < 0) throw new ConvexError("Monto inválido");
    const plan = args.planId ? await ctx.db.get("planes", args.planId) : null;
    await ctx.db.insert("pagos", { ...args, planNombre: plan?.nombre ?? "Personalizado" });
    await recalcularVencimiento(ctx, args.clientaId);
  },
});

export const eliminar = mutation({
  args: { id: v.id("pagos") },
  handler: async (ctx, { id }) => {
    await requerirAdmin(ctx);
    const pago = await ctx.db.get("pagos", id);
    if (!pago) return;
    await ctx.db.delete("pagos", id);
    await recalcularVencimiento(ctx, pago.clientaId);
  },
});

/** Pagos de un mes ("YYYY-MM"), con totales por método. */
export const delMes = query({
  args: { mes: v.string() },
  handler: async (ctx, { mes }) => {
    await requerirAdmin(ctx);
    const pagos = await ctx.db
      .query("pagos")
      .withIndex("by_fechaPago", (q) =>
        q.gte("fechaPago", `${mes}-01`).lte("fechaPago", `${mes}-31`),
      )
      .order("desc")
      .collect();
    const conClienta = await Promise.all(
      pagos.map(async (p) => ({ ...p, clienta: await ctx.db.get("clientas", p.clientaId) })),
    );
    const porMetodo: Record<string, number> = {};
    for (const p of pagos) porMetodo[p.metodo] = (porMetodo[p.metodo] ?? 0) + p.monto;
    return {
      pagos: conClienta,
      total: pagos.reduce((s, p) => s + p.monto, 0),
      porMetodo,
    };
  },
});

export const misPagos = query({
  args: {},
  handler: async (ctx) => {
    const { clienta } = await requerirClienta(ctx);
    return await ctx.db
      .query("pagos")
      .withIndex("by_clienta", (q) => q.eq("clientaId", clienta._id))
      .order("desc")
      .take(24);
  },
});

/** Ingresos de los últimos 6 meses para el gráfico del panel. */
export const ingresosMensuales = query({
  args: {},
  handler: async (ctx) => {
    await requerirAdmin(ctx);
    const fecha = hoy();
    const meses: string[] = [];
    let [y, m] = fecha.split("-").map(Number);
    for (let i = 0; i < 6; i++) {
      meses.unshift(`${y}-${String(m).padStart(2, "0")}`);
      m--;
      if (m === 0) {
        m = 12;
        y--;
      }
    }
    const pagos = await ctx.db
      .query("pagos")
      .withIndex("by_fechaPago", (q) => q.gte("fechaPago", `${meses[0]}-01`))
      .collect();
    return meses.map((mes) => ({
      mes,
      total: pagos.filter((p) => p.fechaPago.startsWith(mes)).reduce((s, p) => s + p.monto, 0),
      cantidad: pagos.filter((p) => p.fechaPago.startsWith(mes)).length,
    }));
  },
});
