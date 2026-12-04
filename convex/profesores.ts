import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { components } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { obtenerConfig, requerirAdmin, requerirStaff } from "./lib/permisos";
import { estadoMensualidad } from "./lib/mensualidad";
import { hoy, sumarDias } from "./lib/fechas";
import { normalizarDni } from "./lib/util";
import { crearCuenta } from "./usuarios";

export const listar = query({
  args: {},
  handler: async (ctx) => {
    await requerirAdmin(ctx);
    return await ctx.db.query("profesores").collect();
  },
});

export const guardar = mutation({
  args: {
    id: v.optional(v.id("profesores")),
    nombre: v.string(),
    telefono: v.optional(v.string()),
    dni: v.optional(v.string()),
    color: v.string(),
    activo: v.boolean(),
    clave: v.optional(v.string()),
  },
  handler: async (ctx, { id, clave, ...datos }) => {
    await requerirAdmin(ctx);
    if (!datos.nombre.trim()) throw new ConvexError("El nombre es obligatorio");
    const dni = datos.dni ? normalizarDni(datos.dni) : undefined;
    const actual = id ? await ctx.db.get("profesores", id) : null;

    if (actual?.userId && dni !== actual.dni) {
      throw new ConvexError("No se puede cambiar el DNI de un profe que ya tiene cuenta");
    }
    if (dni && dni !== actual?.dni) {
      const otro = await ctx.db
        .query("profesores")
        .withIndex("by_dni", (q) => q.eq("dni", dni))
        .unique();
      if (otro) throw new ConvexError(`Ese DNI ya es de ${otro.nombre}`);
    }
    if (!id && dni && !clave?.trim()) {
      const yaHayCuenta = await ctx.runQuery(components.authUsername.public.getUserIdByUsername, { username: dni });
      if (!yaHayCuenta) throw new ConvexError("Poné una clave temporal para que el profe pueda entrar");
    }

    const campos = { ...datos, nombre: datos.nombre.trim(), dni };
    const profesorId = id ?? (await ctx.db.insert("profesores", campos));
    if (id) await ctx.db.patch("profesores", id, campos);

    if (dni && !actual?.userId) {
      const existente = await ctx.runQuery(components.authUsername.public.getUserIdByUsername, { username: dni });
      if (existente) {
        const user = await ctx.db.get("users", existente as Id<"users">);
        if (user) {
          await ctx.db.patch("profesores", profesorId, { userId: user._id });
          await ctx.db.patch("users", user._id, {
            profesorId,
            rol: user.rol === "admin" ? "admin" : "profe",
          });
        }
      } else if (clave?.trim()) {
        try {
          const userId = await crearCuenta(ctx, {
            username: dni,
            nombre: datos.nombre.trim(),
            clave,
            rol: "profe",
            profesorId,
          });
          await ctx.db.patch("profesores", profesorId, { userId });
        } catch (error) {
          if (!id) await ctx.db.delete("profesores", profesorId);
          throw error;
        }
      }
    }
  },
});

export const eliminar = mutation({
  args: { id: v.id("profesores") },
  handler: async (ctx, { id }) => {
    await requerirAdmin(ctx);
    const turno = await ctx.db
      .query("turnos")
      .filter((q) => q.eq(q.field("profesorId"), id))
      .first();
    if (turno) {
      throw new ConvexError("Tiene horarios asignados. Reasignalos o desactivá al profe.");
    }
    const profesor = await ctx.db.get("profesores", id);
    if (profesor?.userId) {
      const user = await ctx.db.get("users", profesor.userId);
      if (user) {
        await ctx.db.patch("users", user._id, {
          profesorId: undefined,
          rol: user.rol === "admin" ? "admin" : "clienta",
        });
      }
    }
    await ctx.db.delete("profesores", id);
  },
});

/** Alumnas que reservaron en las clases del profe (últimos 60 días y próximos 30). */
export const misAlumnas = query({
  args: {},
  handler: async (ctx) => {
    const { user, profesorId } = await requerirStaff(ctx);
    const idProfe = profesorId ?? user.profesorId;
    if (!idProfe) return [];
    const config = await obtenerConfig(ctx);
    const fechaHoy = hoy();
    const desde = sumarDias(fechaHoy, -60);
    const hasta = sumarDias(fechaHoy, 30);
    const turnos = (await ctx.db.query("turnos").collect()).filter((t) => t.profesorId === idProfe);

    const porClienta = new Map<
      Id<"clientas">,
      { clases: number; presentes: number; ultima?: string; proxima?: string }
    >();
    for (const t of turnos) {
      const reservas = await ctx.db
        .query("reservas")
        .withIndex("by_turno_fecha", (q) => q.eq("turnoId", t._id).gte("fecha", desde).lte("fecha", hasta))
        .collect();
      for (const r of reservas) {
        if (r.estado === "cancelada") continue;
        const a = porClienta.get(r.clientaId) ?? { clases: 0, presentes: 0 };
        const tomada = r.fecha < fechaHoy || r.estado !== "confirmada";
        if (tomada) {
          a.clases++;
          if (r.estado === "presente") a.presentes++;
          if (!a.ultima || r.fecha > a.ultima) a.ultima = r.fecha;
        } else if (!a.proxima || r.fecha < a.proxima) {
          a.proxima = r.fecha;
        }
        porClienta.set(r.clientaId, a);
      }
    }

    const alumnas = await Promise.all(
      [...porClienta.entries()].map(async ([id, datos]) => {
        const c = await ctx.db.get("clientas", id);
        if (!c) return null;
        return {
          _id: c._id,
          nombre: c.nombre,
          telefono: c.telefono,
          notas: c.notas,
          ...datos,
          estado: estadoMensualidad(c.vencimiento, fechaHoy, config.diasAvisoVencimiento).estado,
        };
      }),
    );
    return alumnas
      .filter((a): a is NonNullable<typeof a> => a !== null)
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  },
});
