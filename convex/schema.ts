import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const vMetodoPago = v.union(
  v.literal("efectivo"),
  v.literal("transferencia"),
  v.literal("mercadopago"),
  v.literal("tarjeta"),
  v.literal("otro"),
);

export const vRol = v.union(v.literal("admin"), v.literal("profe"), v.literal("clienta"));

export const vEstadoReserva = v.union(
  v.literal("confirmada"),
  v.literal("cancelada"),
  v.literal("presente"),
  v.literal("ausente"),
);

export default defineSchema({
  users: defineTable({
    rol: vRol,
    nombre: v.optional(v.string()),
    clientaId: v.optional(v.id("clientas")),
    profesorId: v.optional(v.id("profesores")),
    // Clave temporal (puede ser corta, ej. "1234"): sirve solo para entrar y elegir una contraseña real.
    claveInicialHash: v.optional(v.string()),
    intentosClaveInicial: v.optional(v.number()),
    debeCambiarClave: v.optional(v.boolean()),
  }).index("by_rol", ["rol"]),

  clientas: defineTable({
    nombre: v.string(),
    telefono: v.string(),
    dni: v.string(),
    notas: v.optional(v.string()),
    userId: v.optional(v.id("users")),
    activa: v.boolean(),
    // Fecha "YYYY-MM-DD" hasta la que la mensualidad está paga (derivada de `pagos`).
    vencimiento: v.optional(v.string()),
    planId: v.optional(v.id("planes")),
  })
    .index("by_dni", ["dni"])
    .index("by_userId", ["userId"])
    .index("by_vencimiento", ["vencimiento"]),

  profesores: defineTable({
    nombre: v.string(),
    telefono: v.optional(v.string()),
    // El DNI es el usuario. Al darlo de alta, la primera clave también es el DNI.
    dni: v.optional(v.string()),
    userId: v.optional(v.id("users")),
    color: v.string(),
    activo: v.boolean(),
  }).index("by_dni", ["dni"]),

  planes: defineTable({
    nombre: v.string(),
    precio: v.number(),
    // Sin valor = clases libres.
    clasesPorSemana: v.optional(v.number()),
    activo: v.boolean(),
  }),

  pagos: defineTable({
    clientaId: v.id("clientas"),
    planId: v.optional(v.id("planes")),
    planNombre: v.string(),
    monto: v.number(),
    fechaPago: v.string(),
    desde: v.string(),
    hasta: v.string(),
    metodo: vMetodoPago,
    nota: v.optional(v.string()),
  })
    .index("by_clienta", ["clientaId"])
    .index("by_fechaPago", ["fechaPago"]),

  turnos: defineTable({
    nombre: v.string(),
    profesorId: v.id("profesores"),
    diaSemana: v.number(),
    horaInicio: v.string(),
    duracionMin: v.number(),
    camas: v.number(),
    activo: v.boolean(),
  }).index("by_dia", ["diaSemana"]),

  reservas: defineTable({
    turnoId: v.id("turnos"),
    clientaId: v.id("clientas"),
    fecha: v.string(),
    estado: vEstadoReserva,
  })
    .index("by_turno_fecha", ["turnoId", "fecha"])
    .index("by_clienta_fecha", ["clientaId", "fecha"])
    .index("by_fecha", ["fecha"]),

  suspensiones: defineTable({
    turnoId: v.id("turnos"),
    fecha: v.string(),
    motivo: v.optional(v.string()),
  })
    .index("by_turno_fecha", ["turnoId", "fecha"])
    .index("by_fecha", ["fecha"]),

  config: defineTable({
    nombreEstudio: v.string(),
    horasMinCancelacion: v.number(),
    diasAnticipacion: v.number(),
    diasAvisoVencimiento: v.number(),
    diasGracia: v.number(),
  }),
});
