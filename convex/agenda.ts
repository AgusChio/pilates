import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import {
  obtenerConfig,
  requerirAdmin,
  requerirClienta,
  requerirStaff,
  requerirUsuario,
  usuarioActual,
} from "./lib/permisos";
import {
  diaSemana,
  formatoFechaCorta,
  hoy,
  horaFin,
  inicioSemana,
  sumarDias,
  timestampClase,
} from "./lib/fechas";
import { vEstadoReserva } from "./schema";
import { plural } from "./lib/util";

const ESTADOS_OCUPAN = new Set(["confirmada", "presente", "ausente"]);

async function reservasDeClase(ctx: QueryCtx, turnoId: Id<"turnos">, fecha: string) {
  return await ctx.db
    .query("reservas")
    .withIndex("by_turno_fecha", (q) => q.eq("turnoId", turnoId).eq("fecha", fecha))
    .collect();
}

export async function clasesDelDia(
  ctx: QueryCtx,
  fecha: string,
  opciones: { incluirInactivos: boolean; clientaId?: Id<"clientas">; profesorId?: Id<"profesores"> },
) {
  const turnos = await ctx.db
    .query("turnos")
    .withIndex("by_dia", (q) => q.eq("diaSemana", diaSemana(fecha)))
    .collect();
  const visibles = turnos.filter(
    (t) =>
      (t.activo || opciones.incluirInactivos) &&
      (!opciones.profesorId || t.profesorId === opciones.profesorId),
  );
  const ahora = Date.now();
  const clases = await Promise.all(
    visibles.map(async (t) => {
      const [reservas, suspension, profesor] = await Promise.all([
        reservasDeClase(ctx, t._id, fecha),
        ctx.db
          .query("suspensiones")
          .withIndex("by_turno_fecha", (q) => q.eq("turnoId", t._id).eq("fecha", fecha))
          .unique(),
        ctx.db.get("profesores", t.profesorId),
      ]);
      const ocupadas = reservas.filter((r) => ESTADOS_OCUPAN.has(r.estado)).length;
      const mia = opciones.clientaId
        ? reservas.find((r) => r.clientaId === opciones.clientaId && r.estado !== "cancelada")
        : undefined;
      return {
        turnoId: t._id,
        fecha,
        nombre: t.nombre,
        horaInicio: t.horaInicio,
        horaFin: horaFin(t.horaInicio, t.duracionMin),
        duracionMin: t.duracionMin,
        camas: t.camas,
        ocupadas,
        libres: Math.max(0, t.camas - ocupadas),
        activo: t.activo,
        profesor: profesor ? { nombre: profesor.nombre, color: profesor.color } : null,
        suspendida: suspension !== null,
        motivoSuspension: suspension?.motivo,
        pasada: timestampClase(fecha, t.horaInicio) <= ahora,
        miReserva: mia ? { _id: mia._id, estado: mia.estado } : null,
      };
    }),
  );
  return clases.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
}

/** Agenda de varios días. Las clientas ven solo hasta los días de anticipación configurados. */
export const dias = query({
  args: { desde: v.string(), cantidad: v.number() },
  handler: async (ctx, { desde, cantidad }) => {
    const user = await usuarioActual(ctx);
    if (!user) return [];
    const esClienta = user.rol === "clienta";
    const profesorId = user.rol === "profe" ? user.profesorId : undefined;
    const config = await obtenerConfig(ctx);
    const limite = esClienta ? sumarDias(hoy(), config.diasAnticipacion) : null;

    const clienta = esClienta && user.clientaId ? await ctx.db.get("clientas", user.clientaId) : null;
    const plan = clienta?.planId ? await ctx.db.get("planes", clienta.planId) : null;
    // Reservas de la clienta en las semanas visibles, para avisar antes de que toque "Reservar".
    const usadasPorSemana = new Map<string, number>();
    if (clienta && plan?.clasesPorSemana) {
      const reservas = await ctx.db
        .query("reservas")
        .withIndex("by_clienta_fecha", (q) =>
          q
            .eq("clientaId", clienta._id)
            .gte("fecha", inicioSemana(desde))
            .lte("fecha", sumarDias(desde, cantidad + 7)),
        )
        .collect();
      for (const r of reservas) {
        if (r.estado === "cancelada") continue;
        const semana = inicioSemana(r.fecha);
        usadasPorSemana.set(semana, (usadasPorSemana.get(semana) ?? 0) + 1);
      }
    }
    const cubreHasta = clienta?.vencimiento ? sumarDias(clienta.vencimiento, config.diasGracia) : null;

    const resultado = [];
    for (let i = 0; i < Math.min(cantidad, 31); i++) {
      const fecha = sumarDias(desde, i);
      if (limite && fecha > limite) break;
      const clases = await clasesDelDia(ctx, fecha, {
        incluirInactivos: false,
        clientaId: user.clientaId,
        profesorId,
      });
      let bloqueo: string | null = null;
      if (clienta) {
        const reservadaHoy = clases.find((c) => c.miReserva);
        if (reservadaHoy) bloqueo = `Ya tenés la clase de las ${reservadaHoy.horaInicio}. Cancelala para cambiar de horario`;
        else if (!cubreHasta) bloqueo = "Sin mensualidad registrada";
        else if (fecha > cubreHasta) bloqueo = "Tu mensualidad no cubre esta fecha";
        else if (
          plan?.clasesPorSemana &&
          (usadasPorSemana.get(inicioSemana(fecha)) ?? 0) >= plan.clasesPorSemana
        ) {
          bloqueo = `Ya usaste tus ${plan.clasesPorSemana} clases de esta semana`;
        }
      }
      resultado.push({ fecha, bloqueo, clases });
    }
    return resultado;
  },
});

export const detalleClase = query({
  args: { turnoId: v.id("turnos"), fecha: v.string() },
  handler: async (ctx, { turnoId, fecha }) => {
    const { profesorId } = await requerirStaff(ctx);
    const turno = await ctx.db.get("turnos", turnoId);
    if (!turno) return null;
    if (profesorId && turno.profesorId !== profesorId) throw new ConvexError("Esta clase no es tuya");
    const config = await obtenerConfig(ctx);
    const reservas = await reservasDeClase(ctx, turnoId, fecha);
    const conClienta = await Promise.all(
      reservas.map(async (r) => {
        const c = await ctx.db.get("clientas", r.clientaId);
        return {
          ...r,
          clienta: c
            ? {
                _id: c._id,
                nombre: c.nombre,
                telefono: c.telefono,
                notas: c.notas,
                vencimiento: c.vencimiento,
                cubierta: !!c.vencimiento && fecha <= sumarDias(c.vencimiento, config.diasGracia),
              }
            : null,
        };
      }),
    );
    const suspension = await ctx.db
      .query("suspensiones")
      .withIndex("by_turno_fecha", (q) => q.eq("turnoId", turnoId).eq("fecha", fecha))
      .unique();
    return {
      turno,
      profesor: await ctx.db.get("profesores", turno.profesorId),
      fecha,
      horaFin: horaFin(turno.horaInicio, turno.duracionMin),
      reservas: conClienta.sort((a, b) =>
        (a.clienta?.nombre ?? "").localeCompare(b.clienta?.nombre ?? ""),
      ),
      suspension,
    };
  },
});

async function validarYReservar(
  ctx: MutationCtx,
  {
    turnoId,
    fecha,
    clienta,
    porAdmin,
  }: { turnoId: Id<"turnos">; fecha: string; clienta: Doc<"clientas">; porAdmin: boolean },
) {
  const config = await obtenerConfig(ctx);
  const turno = await ctx.db.get("turnos", turnoId);
  if (!turno || !turno.activo) throw new ConvexError("Esa clase no está disponible");
  if (diaSemana(fecha) !== turno.diaSemana) throw new ConvexError("La fecha no corresponde a esa clase");
  if (timestampClase(fecha, turno.horaInicio) <= Date.now()) {
    throw new ConvexError("La clase ya empezó o ya pasó");
  }

  const suspension = await ctx.db
    .query("suspensiones")
    .withIndex("by_turno_fecha", (q) => q.eq("turnoId", turnoId).eq("fecha", fecha))
    .unique();
  if (suspension) throw new ConvexError("Esa clase está suspendida");

  if (!porAdmin) {
    if (fecha > sumarDias(hoy(), config.diasAnticipacion)) {
      throw new ConvexError(`Solo podés reservar con hasta ${config.diasAnticipacion} días de anticipación`);
    }
    if (!clienta.vencimiento) {
      throw new ConvexError("No tenés una mensualidad registrada. Consultá en el estudio.");
    }
    if (fecha > sumarDias(clienta.vencimiento, config.diasGracia)) {
      throw new ConvexError(
        `Tu mensualidad cubre hasta el ${formatoFechaCorta(clienta.vencimiento)}. Renovala para reservar esta clase.`,
      );
    }
  }

  const reservas = await reservasDeClase(ctx, turnoId, fecha);
  const existente = reservas.find((r) => r.clientaId === clienta._id);
  if (existente && existente.estado !== "cancelada") {
    throw new ConvexError("Ya tiene un lugar en esta clase");
  }
  const ocupadas = reservas.filter((r) => ESTADOS_OCUPAN.has(r.estado)).length;
  if (ocupadas >= turno.camas) throw new ConvexError("No quedan camas libres en esta clase");

  if (!porAdmin) {
    const otraDelDia = (
      await ctx.db
        .query("reservas")
        .withIndex("by_clienta_fecha", (q) => q.eq("clientaId", clienta._id).eq("fecha", fecha))
        .collect()
    ).find((r) => r.turnoId !== turnoId && r.estado !== "cancelada");
    if (otraDelDia) {
      const otroTurno = await ctx.db.get("turnos", otraDelDia.turnoId);
      throw new ConvexError(
        `Ya tenés una clase reservada ese día${otroTurno ? ` a las ${otroTurno.horaInicio}` : ""}. Cancelala si querés cambiar de horario.`,
      );
    }
  }

  if (!porAdmin && clienta.planId) {
    const plan = await ctx.db.get("planes", clienta.planId);
    if (plan?.clasesPorSemana) {
      const lunes = inicioSemana(fecha);
      const semana = await ctx.db
        .query("reservas")
        .withIndex("by_clienta_fecha", (q) =>
          q.eq("clientaId", clienta._id).gte("fecha", lunes).lte("fecha", sumarDias(lunes, 6)),
        )
        .collect();
      const usadas = semana.filter((r) => r.estado !== "cancelada").length;
      if (usadas >= plan.clasesPorSemana) {
        throw new ConvexError(
          `Tu plan "${plan.nombre}" incluye ${plural(plan.clasesPorSemana, "clase", "clases")} por semana y ya las reservaste`,
        );
      }
    }
  }

  if (existente) {
    await ctx.db.patch("reservas", existente._id, { estado: "confirmada" });
    return existente._id;
  }
  return await ctx.db.insert("reservas", { turnoId, clientaId: clienta._id, fecha, estado: "confirmada" });
}

export const reservar = mutation({
  args: { turnoId: v.id("turnos"), fecha: v.string() },
  handler: async (ctx, { turnoId, fecha }) => {
    const { clienta } = await requerirClienta(ctx);
    return await validarYReservar(ctx, { turnoId, fecha, clienta, porAdmin: false });
  },
});

export const agregarClienta = mutation({
  args: { turnoId: v.id("turnos"), fecha: v.string(), clientaId: v.id("clientas") },
  handler: async (ctx, { turnoId, fecha, clientaId }) => {
    await requerirAdmin(ctx);
    const clienta = await ctx.db.get("clientas", clientaId);
    if (!clienta) throw new ConvexError("No existe la clienta");
    return await validarYReservar(ctx, { turnoId, fecha, clienta, porAdmin: true });
  },
});

export const cancelar = mutation({
  args: { reservaId: v.id("reservas") },
  handler: async (ctx, { reservaId }) => {
    const user = await requerirUsuario(ctx);
    const reserva = await ctx.db.get("reservas", reservaId);
    if (!reserva) throw new ConvexError("No existe la reserva");
    if (user.rol !== "admin") {
      if (reserva.clientaId !== user.clientaId) throw new ConvexError("No es tu reserva");
      const turno = await ctx.db.get("turnos", reserva.turnoId);
      const config = await obtenerConfig(ctx);
      const inicio = turno ? timestampClase(reserva.fecha, turno.horaInicio) : 0;
      if (inicio - Date.now() < config.horasMinCancelacion * 3600_000) {
        throw new ConvexError(
          `Solo podés cancelar hasta ${config.horasMinCancelacion} hs antes de la clase. Avisá al estudio.`,
        );
      }
    }
    await ctx.db.patch("reservas", reservaId, { estado: "cancelada" });
  },
});

export const marcarAsistencia = mutation({
  args: { reservaId: v.id("reservas"), estado: vEstadoReserva },
  handler: async (ctx, { reservaId, estado }) => {
    const { profesorId } = await requerirStaff(ctx);
    const reserva = await ctx.db.get("reservas", reservaId);
    if (!reserva) throw new ConvexError("No existe la reserva");
    if (profesorId) {
      const turno = await ctx.db.get("turnos", reserva.turnoId);
      if (turno?.profesorId !== profesorId) throw new ConvexError("Esta clase no es tuya");
      if (estado === "cancelada") throw new ConvexError("Solo el estudio puede cancelar reservas");
    }
    await ctx.db.patch("reservas", reservaId, { estado });
  },
});

export const suspender = mutation({
  args: { turnoId: v.id("turnos"), fecha: v.string(), motivo: v.optional(v.string()) },
  handler: async (ctx, { turnoId, fecha, motivo }) => {
    await requerirAdmin(ctx);
    const existe = await ctx.db
      .query("suspensiones")
      .withIndex("by_turno_fecha", (q) => q.eq("turnoId", turnoId).eq("fecha", fecha))
      .unique();
    if (!existe) await ctx.db.insert("suspensiones", { turnoId, fecha, motivo });
    for (const r of await reservasDeClase(ctx, turnoId, fecha)) {
      if (r.estado === "confirmada") await ctx.db.patch("reservas", r._id, { estado: "cancelada" });
    }
  },
});

export const reactivar = mutation({
  args: { turnoId: v.id("turnos"), fecha: v.string() },
  handler: async (ctx, { turnoId, fecha }) => {
    await requerirAdmin(ctx);
    const s = await ctx.db
      .query("suspensiones")
      .withIndex("by_turno_fecha", (q) => q.eq("turnoId", turnoId).eq("fecha", fecha))
      .unique();
    if (s) await ctx.db.delete("suspensiones", s._id);
  },
});

export const misReservas = query({
  args: {},
  handler: async (ctx) => {
    const { clienta } = await requerirClienta(ctx);
    const desde = sumarDias(hoy(), -30);
    const reservas = await ctx.db
      .query("reservas")
      .withIndex("by_clienta_fecha", (q) => q.eq("clientaId", clienta._id).gte("fecha", desde))
      .collect();
    const ahora = Date.now();
    const lista = await Promise.all(
      reservas
        .filter((r) => r.estado !== "cancelada")
        .map(async (r) => {
          const turno = await ctx.db.get("turnos", r.turnoId);
          const profesor = turno ? await ctx.db.get("profesores", turno.profesorId) : null;
          const suspendida = await ctx.db
            .query("suspensiones")
            .withIndex("by_turno_fecha", (q) => q.eq("turnoId", r.turnoId).eq("fecha", r.fecha))
            .unique();
          return {
            ...r,
            nombre: turno?.nombre ?? "Clase eliminada",
            horaInicio: turno?.horaInicio ?? "00:00",
            horaFin: turno ? horaFin(turno.horaInicio, turno.duracionMin) : "",
            profesor: profesor?.nombre ?? null,
            suspendida: suspendida !== null,
            futura: turno ? timestampClase(r.fecha, turno.horaInicio) > ahora : false,
          };
        }),
    );
    return lista.sort((a, b) =>
      (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio),
    );
  },
});
