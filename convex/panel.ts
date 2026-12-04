import { query } from "./_generated/server";
import { obtenerConfig, requerirAdmin } from "./lib/permisos";
import { estadoMensualidad } from "./lib/mensualidad";
import { hoy, sumarDias } from "./lib/fechas";
import { clasesDelDia } from "./agenda";

export const resumen = query({
  args: {},
  handler: async (ctx) => {
    await requerirAdmin(ctx);
    const config = await obtenerConfig(ctx);
    const fechaHoy = hoy();
    const clientas = (await ctx.db.query("clientas").collect()).filter((c) => c.activa);

    const conEstado = clientas.map((c) => ({
      _id: c._id,
      nombre: c.nombre,
      telefono: c.telefono,
      vencimiento: c.vencimiento,
      ...estadoMensualidad(c.vencimiento, fechaHoy, config.diasAvisoVencimiento),
    }));
    const porVencer = conEstado
      .filter((c) => c.estado === "por_vencer")
      .sort((a, b) => (a.diasRestantes ?? 0) - (b.diasRestantes ?? 0));
    const vencidasRecientes = conEstado
      .filter((c) => c.estado === "vencida" && (c.diasRestantes ?? 0) >= -30)
      .sort((a, b) => (b.diasRestantes ?? 0) - (a.diasRestantes ?? 0));

    const mes = fechaHoy.slice(0, 7);
    const pagosMes = await ctx.db
      .query("pagos")
      .withIndex("by_fechaPago", (q) => q.gte("fechaPago", `${mes}-01`).lte("fechaPago", `${mes}-31`))
      .collect();

    const clasesHoy = await clasesDelDia(ctx, fechaHoy, { incluirInactivos: false });
    const clasesManana = await clasesDelDia(ctx, sumarDias(fechaHoy, 1), { incluirInactivos: false });
    const camasHoy = clasesHoy.filter((c) => !c.suspendida).reduce((s, c) => s + c.camas, 0);
    const ocupadasHoy = clasesHoy.filter((c) => !c.suspendida).reduce((s, c) => s + c.ocupadas, 0);

    return {
      fechaHoy,
      totalActivas: clientas.length,
      alDia: conEstado.filter((c) => c.estado === "al_dia" || c.estado === "por_vencer").length,
      vencidas: conEstado.filter((c) => c.estado === "vencida").length,
      sinPago: conEstado.filter((c) => c.estado === "sin_pago").length,
      porVencer,
      vencidasRecientes,
      ingresosMes: pagosMes.reduce((s, p) => s + p.monto, 0),
      pagosMes: pagosMes.length,
      clasesHoy,
      clasesManana,
      ocupacionHoy: camasHoy ? Math.round((ocupadasHoy / camasHoy) * 100) : 0,
    };
  },
});
