import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { obtenerConfig, requerirAdmin } from "./lib/permisos";
import { crearCuenta } from "./usuarios";
import { estadoMensualidad } from "./lib/mensualidad";
import { hoy } from "./lib/fechas";
import { normalizarDni } from "./lib/util";

export const listar = query({
  args: {},
  handler: async (ctx) => {
    await requerirAdmin(ctx);
    const config = await obtenerConfig(ctx);
    const fechaHoy = hoy();
    const planes = new Map((await ctx.db.query("planes").collect()).map((p) => [p._id, p]));
    const clientas = await ctx.db.query("clientas").collect();
    return clientas
      .map((c) => ({
        ...c,
        plan: c.planId ? (planes.get(c.planId) ?? null) : null,
        ...estadoMensualidad(c.vencimiento, fechaHoy, config.diasAvisoVencimiento),
      }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  },
});

export const detalle = query({
  args: { id: v.id("clientas") },
  handler: async (ctx, { id }) => {
    await requerirAdmin(ctx);
    const clienta = await ctx.db.get("clientas", id);
    if (!clienta) return null;
    const config = await obtenerConfig(ctx);
    const pagos = await ctx.db
      .query("pagos")
      .withIndex("by_clienta", (q) => q.eq("clientaId", id))
      .order("desc")
      .collect();
    const reservas = await ctx.db
      .query("reservas")
      .withIndex("by_clienta_fecha", (q) => q.eq("clientaId", id))
      .order("desc")
      .take(30);
    const reservasConTurno = await Promise.all(
      reservas.map(async (r) => ({ ...r, turno: await ctx.db.get("turnos", r.turnoId) })),
    );
    const user = clienta.userId ? await ctx.db.get("users", clienta.userId) : null;
    const asistencias = reservas.filter((r) => r.estado === "presente").length;
    const ausencias = reservas.filter((r) => r.estado === "ausente").length;
    return {
      ...clienta,
      plan: clienta.planId ? await ctx.db.get("planes", clienta.planId) : null,
      ...estadoMensualidad(clienta.vencimiento, hoy(), config.diasAvisoVencimiento),
      pagos,
      reservas: reservasConTurno,
      rolUsuario: user?.rol ?? null,
      asistencias,
      ausencias,
    };
  },
});

const campos = {
  nombre: v.string(),
  telefono: v.string(),
  dni: v.string(),
  notas: v.optional(v.string()),
};

export const crear = mutation({
  args: { ...campos, clave: v.string() },
  handler: async (ctx, datos) => {
    await requerirAdmin(ctx);
    const dni = normalizarDni(datos.dni);
    const nombre = datos.nombre.trim();
    if (!nombre || !dni) throw new ConvexError("Nombre y DNI son obligatorios");
    const existe = await ctx.db
      .query("clientas")
      .withIndex("by_dni", (q) => q.eq("dni", dni))
      .unique();
    if (existe) throw new ConvexError(`Ya existe una clienta con DNI ${dni}: ${existe.nombre}`);
    const id = await ctx.db.insert("clientas", {
      nombre,
      telefono: datos.telefono.trim(),
      dni,
      notas: datos.notas,
      activa: true,
    });
    try {
      const userId = await crearCuenta(ctx, { username: dni, nombre, clave: datos.clave, rol: "clienta", clientaId: id });
      await ctx.db.patch("clientas", id, { userId });
    } catch (error) {
      await ctx.db.delete("clientas", id);
      throw error;
    }
    return id;
  },
});

/** Para una ficha que todavía no tiene ingreso. */
export const crearAcceso = mutation({
  args: { id: v.id("clientas"), clave: v.string() },
  handler: async (ctx, { id, clave }) => {
    await requerirAdmin(ctx);
    const clienta = await ctx.db.get("clientas", id);
    if (!clienta) throw new ConvexError("No existe la clienta");
    if (clienta.userId) throw new ConvexError("Ya tiene cuenta");
    const userId = await crearCuenta(ctx, {
      username: clienta.dni,
      nombre: clienta.nombre,
      clave,
      rol: "clienta",
      clientaId: id,
    });
    await ctx.db.patch("clientas", id, { userId });
  },
});

export const actualizar = mutation({
  args: { id: v.id("clientas"), ...campos },
  handler: async (ctx, { id, ...datos }) => {
    await requerirAdmin(ctx);
    const clienta = await ctx.db.get("clientas", id);
    if (!clienta) throw new ConvexError("No existe la clienta");
    const dni = normalizarDni(datos.dni);
    if (dni !== clienta.dni) {
      if (clienta.userId) {
        throw new ConvexError("No se puede cambiar el DNI de una clienta con cuenta (es su usuario)");
      }
      const existe = await ctx.db
        .query("clientas")
        .withIndex("by_dni", (q) => q.eq("dni", dni))
        .unique();
      if (existe) throw new ConvexError("Ya existe otra clienta con ese DNI");
    }
    await ctx.db.patch("clientas", id, { ...datos, nombre: datos.nombre.trim(), dni });
    if (clienta.userId) await ctx.db.patch("users", clienta.userId, { nombre: datos.nombre.trim() });
  },
});

export const cambiarActiva = mutation({
  args: { id: v.id("clientas"), activa: v.boolean() },
  handler: async (ctx, { id, activa }) => {
    await requerirAdmin(ctx);
    await ctx.db.patch("clientas", id, { activa });
  },
});

/** Clientas activas para elegir en selects (agregar a clase, registrar pago). */
export const opciones = query({
  args: {},
  handler: async (ctx) => {
    await requerirAdmin(ctx);
    const clientas = await ctx.db.query("clientas").collect();
    return clientas
      .filter((c) => c.activa)
      .map((c) => ({ _id: c._id, nombre: c.nombre, dni: c.dni, vencimiento: c.vencimiento, planId: c.planId }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  },
});
