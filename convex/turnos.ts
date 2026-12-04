import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requerirAdmin } from "./lib/permisos";
import { hoy } from "./lib/fechas";

export const listar = query({
  args: {},
  handler: async (ctx) => {
    await requerirAdmin(ctx);
    const turnos = await ctx.db.query("turnos").collect();
    const profesores = new Map(
      (await ctx.db.query("profesores").collect()).map((p) => [p._id, p]),
    );
    return turnos
      .map((t) => ({ ...t, profesor: profesores.get(t.profesorId) ?? null }))
      .sort((a, b) => a.diaSemana - b.diaSemana || a.horaInicio.localeCompare(b.horaInicio));
  },
});

const campos = {
  nombre: v.string(),
  profesorId: v.id("profesores"),
  horaInicio: v.string(),
  duracionMin: v.number(),
  camas: v.number(),
  activo: v.boolean(),
};

function validar(d: { nombre: string; horaInicio: string; duracionMin: number; camas: number }) {
  if (!d.nombre.trim()) throw new ConvexError("Poné un nombre para la clase");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.horaInicio)) throw new ConvexError("Hora inválida");
  if (d.duracionMin < 10 || d.duracionMin > 300) throw new ConvexError("Duración inválida");
  if (!Number.isInteger(d.camas) || d.camas < 1) throw new ConvexError("Tiene que haber al menos 1 cama");
}

/** Crea el mismo horario en varios días de la semana a la vez. */
export const crear = mutation({
  args: { diasSemana: v.array(v.number()), ...campos },
  handler: async (ctx, { diasSemana, ...datos }) => {
    await requerirAdmin(ctx);
    validar(datos);
    if (diasSemana.length === 0) throw new ConvexError("Elegí al menos un día");
    for (const diaSemana of new Set(diasSemana)) {
      await ctx.db.insert("turnos", { ...datos, diaSemana });
    }
  },
});

export const actualizar = mutation({
  args: { id: v.id("turnos"), diaSemana: v.number(), ...campos },
  handler: async (ctx, { id, ...datos }) => {
    await requerirAdmin(ctx);
    validar(datos);
    await ctx.db.replace("turnos", id, datos);
  },
});

export const eliminar = mutation({
  args: { id: v.id("turnos") },
  handler: async (ctx, { id }) => {
    await requerirAdmin(ctx);
    const futura = await ctx.db
      .query("reservas")
      .withIndex("by_turno_fecha", (q) => q.eq("turnoId", id).gte("fecha", hoy()))
      .filter((q) => q.eq(q.field("estado"), "confirmada"))
      .first();
    if (futura) {
      throw new ConvexError("Este horario tiene reservas próximas. Desactivalo o cancelá las reservas primero.");
    }
    await ctx.db.delete("turnos", id);
  },
});
