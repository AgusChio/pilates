import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { components } from "./_generated/api";
import { requerirAdmin, requerirUsuario, usuarioActual } from "./lib/permisos";
import { hashClave, MAX_INTENTOS_CLAVE_TEMPORAL, MIN_CLAVE_TEMPORAL } from "./lib/claves";

/** Crea un usuario con clave temporal. La primera vez que entra tiene que elegir su contraseña. */
export async function crearCuenta(
  ctx: MutationCtx,
  datos: {
    username: string;
    nombre: string;
    clave: string;
    rol: "clienta" | "profe";
    clientaId?: Id<"clientas">;
    profesorId?: Id<"profesores">;
  },
) {
  const username = datos.username.trim().toLowerCase();
  const clave = datos.clave.trim();
  if (!username) throw new ConvexError("El DNI es obligatorio");
  if (clave.length < MIN_CLAVE_TEMPORAL) {
    throw new ConvexError(`La clave temporal debe tener al menos ${MIN_CLAVE_TEMPORAL} caracteres`);
  }
  const tomado = await ctx.runQuery(components.authUsername.public.getUserIdByUsername, { username });
  if (tomado) throw new ConvexError("Ya existe una cuenta con ese DNI");
  const userId = await ctx.db.insert("users", {
    rol: datos.rol,
    nombre: datos.nombre,
    clientaId: datos.clientaId,
    profesorId: datos.profesorId,
    claveInicialHash: await hashClave(clave),
    intentosClaveInicial: 0,
    debeCambiarClave: true,
  });
  const r = await ctx.runMutation(components.authUsername.public.setUsername, { userId, username });
  if (!r.success) {
    await ctx.db.delete("users", userId);
    throw new ConvexError("No se pudo crear la cuenta. Revisá el DNI.");
  }
  return userId;
}

export const crearUsuario = internalMutation({
  args: { method: v.object({ name: v.string(), profile: v.any() }) },
  returns: v.id("users"),
  handler: async (ctx) => {
    const hayAdmin = await ctx.db
      .query("users")
      .withIndex("by_rol", (q) => q.eq("rol", "admin"))
      .first();
    return await ctx.db.insert("users", { rol: hayAdmin ? "clienta" : "admin" });
  },
});

export const yo = query({
  args: {},
  handler: async (ctx) => {
    const user = await usuarioActual(ctx);
    if (!user) return null;
    const clienta = user.clientaId ? await ctx.db.get("clientas", user.clientaId) : null;
    const profesor = user.profesorId ? await ctx.db.get("profesores", user.profesorId) : null;
    const plan = clienta?.planId ? await ctx.db.get("planes", clienta.planId) : null;
    const dni = await ctx.runQuery(components.authUsername.public.getUsername, {
      userId: user._id,
    });
    return {
      _id: user._id,
      rol: user.rol,
      nombre: user.nombre ?? clienta?.nombre ?? profesor?.nombre ?? null,
      dni,
      clienta,
      profesor,
      plan,
      debeCambiarClave: user.debeCambiarClave === true,
      registroCompleto: user.nombre !== undefined || clienta !== null || profesor !== null,
    };
  },
});

/** Después del sign up: guarda nombre y teléfono, y vincula la cuenta por DNI a un profe o a una ficha de clienta. */
export const completarRegistro = mutation({
  args: { nombre: v.string(), telefono: v.string() },
  handler: async (ctx, { nombre, telefono }) => {
    const user = await requerirUsuario(ctx);
    nombre = nombre.trim();
    telefono = telefono.trim();
    if (!nombre || !telefono) throw new ConvexError("Completá nombre y teléfono");

    const dni = await ctx.runQuery(components.authUsername.public.getUsername, {
      userId: user._id,
    });
    if (!dni) throw new ConvexError("No se encontró el DNI de la cuenta");

    const profesor = await ctx.db
      .query("profesores")
      .withIndex("by_dni", (q) => q.eq("dni", dni))
      .unique();
    if (profesor && (!profesor.userId || profesor.userId === user._id)) {
      await ctx.db.patch("profesores", profesor._id, {
        userId: user._id,
        telefono: profesor.telefono || telefono,
      });
      await ctx.db.patch("users", user._id, {
        nombre: profesor.nombre,
        profesorId: profesor._id,
        rol: user.rol === "admin" ? "admin" : "profe",
      });
      return;
    }

    if (user.rol === "admin") {
      await ctx.db.patch("users", user._id, { nombre });
      return;
    }

    const existente = await ctx.db
      .query("clientas")
      .withIndex("by_dni", (q) => q.eq("dni", dni))
      .unique();
    if (existente?.userId && existente.userId !== user._id) {
      throw new ConvexError("Ya existe una cuenta con ese DNI");
    }

    let clientaId;
    if (existente) {
      await ctx.db.patch("clientas", existente._id, { userId: user._id, telefono, nombre });
      clientaId = existente._id;
    } else {
      clientaId = await ctx.db.insert("clientas", {
        nombre,
        telefono,
        dni,
        userId: user._id,
        activa: true,
      });
    }
    await ctx.db.patch("users", user._id, { clientaId, nombre });
  },
});

export const actualizarMisDatos = mutation({
  args: { nombre: v.string(), telefono: v.string() },
  handler: async (ctx, { nombre, telefono }) => {
    const user = await requerirUsuario(ctx);
    nombre = nombre.trim();
    telefono = telefono.trim();
    if (!nombre) throw new ConvexError("El nombre es obligatorio");
    await ctx.db.patch("users", user._id, { nombre });
    if (user.clientaId) {
      await ctx.db.patch("clientas", user.clientaId, { nombre, telefono });
    }
    if (user.profesorId) {
      await ctx.db.patch("profesores", user.profesorId, { nombre, telefono: telefono || undefined });
    }
  },
});

export const listarAdmins = query({
  args: {},
  handler: async (ctx) => {
    await requerirAdmin(ctx);
    const admins = await ctx.db
      .query("users")
      .withIndex("by_rol", (q) => q.eq("rol", "admin"))
      .collect();
    return await Promise.all(
      admins.map(async (a) => ({
        _id: a._id,
        nombre: a.nombre ?? "(sin nombre)",
        dni: await ctx.runQuery(components.authUsername.public.getUsername, { userId: a._id }),
      })),
    );
  },
});

export const cambiarAdmin = mutation({
  args: { userId: v.id("users"), admin: v.boolean() },
  handler: async (ctx, { userId, admin }) => {
    const yo = await requerirAdmin(ctx);
    if (yo._id === userId && !admin) {
      throw new ConvexError("No podés quitarte el acceso de admin a vos misma");
    }
    const user = await ctx.db.get("users", userId);
    if (!user) throw new ConvexError("No existe el usuario");
    await ctx.db.patch("users", userId, {
      rol: admin ? "admin" : user.profesorId ? "profe" : "clienta",
    });
  },
});

/** El admin le da una clave temporal a una clienta o profe que se olvidó la contraseña. Al entrar la tiene que cambiar. */
export const blanquearContrasena = mutation({
  args: { userId: v.id("users"), nueva: v.string() },
  handler: async (ctx, { userId, nueva }) => {
    await requerirAdmin(ctx);
    nueva = nueva.trim();
    if (nueva.length < MIN_CLAVE_TEMPORAL) {
      throw new ConvexError(`La clave temporal debe tener al menos ${MIN_CLAVE_TEMPORAL} caracteres`);
    }
    await ctx.db.patch("users", userId, {
      claveInicialHash: await hashClave(nueva),
      intentosClaveInicial: 0,
      debeCambiarClave: true,
    });
  },
});

/** Usada por el ingreso con clave temporal. Cuenta los intentos fallidos y bloquea la clave después de varios. */
export const verificarClaveTemporal = internalMutation({
  args: { userId: v.string(), clave: v.string() },
  returns: v.union(v.literal("ok"), v.literal("invalida"), v.literal("bloqueada")),
  handler: async (ctx, { userId, clave }) => {
    const id = ctx.db.normalizeId("users", userId);
    const user = id ? await ctx.db.get("users", id) : null;
    if (!user?.claveInicialHash || !user.debeCambiarClave) return "invalida";
    const intentos = user.intentosClaveInicial ?? 0;
    if (intentos >= MAX_INTENTOS_CLAVE_TEMPORAL) return "bloqueada";
    if ((await hashClave(clave)) !== user.claveInicialHash) {
      await ctx.db.patch("users", user._id, { intentosClaveInicial: intentos + 1 });
      return "invalida";
    }
    await ctx.db.patch("users", user._id, { intentosClaveInicial: 0 });
    return "ok";
  },
});

/** Después de entrar con la clave temporal: guarda la contraseña definitiva. */
export const establecerClaveNueva = mutation({
  args: { nueva: v.string() },
  handler: async (ctx, { nueva }) => {
    const user = await requerirUsuario(ctx);
    if (!user.debeCambiarClave) throw new ConvexError("Tu cuenta ya tiene contraseña");
    const res = await ctx.runMutation(
      components.authPassword.public._internal_dangerous_setPassword,
      { userId: user._id, password: nueva, minimumLength: 10 },
    );
    if (!res.success) {
      throw new ConvexError(
        res.userError.error === "PASSWORD_TOO_COMMON"
          ? "Esa contraseña es demasiado común, elegí otra"
          : "La contraseña debe tener al menos 10 caracteres, sin espacios al inicio ni al final",
      );
    }
    await ctx.db.patch("users", user._id, {
      claveInicialHash: undefined,
      intentosClaveInicial: undefined,
      debeCambiarClave: undefined,
    });
  },
});

/** Borra clientas, sus cuentas, reservas y pagos. No toca al admin, los profes, los horarios ni los planes. */
export const reiniciarClientas = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clientas = await ctx.db.query("clientas").collect();
    for (const clienta of clientas) {
      if (clienta.userId) {
        const user = await ctx.db.get("users", clienta.userId);
        if (user && user.rol !== "admin") {
          await ctx.runMutation(components.authUsername.public.deleteUsername, { userId: user._id });
          await ctx.db.delete("users", user._id);
        } else if (user) {
          await ctx.db.patch("users", user._id, { clientaId: undefined });
        }
      }
      await ctx.db.delete("clientas", clienta._id);
    }
    for (const user of await ctx.db.query("users").collect()) {
      if (user.rol !== "clienta") continue;
      await ctx.runMutation(components.authUsername.public.deleteUsername, { userId: user._id });
      await ctx.db.delete("users", user._id);
    }
    for (const reserva of await ctx.db.query("reservas").collect()) await ctx.db.delete("reservas", reserva._id);
    for (const pago of await ctx.db.query("pagos").collect()) await ctx.db.delete("pagos", pago._id);
    return `Se borraron ${clientas.length} clientas, con sus reservas y pagos`;
  },
});

/**
 * Crea la cuenta de administración con usuario y clave temporal (por defecto pilatesmardel / 1234).
 * Si el usuario ya existe, le vuelve a poner la clave temporal. Se corre con:
 *   npx convex run usuarios:crearAdminInicial
 */
export const crearAdminInicial = internalMutation({
  args: { usuario: v.optional(v.string()), clave: v.optional(v.string()), nombre: v.optional(v.string()) },
  handler: async (ctx, { usuario = "pilatesmardel", clave = "1234", nombre = "Pilates Mardel" }) => {
    usuario = usuario.trim().toLowerCase();
    const existente = await ctx.runQuery(components.authUsername.public.getUserIdByUsername, {
      username: usuario,
    });
    const datos = {
      rol: "admin" as const,
      claveInicialHash: await hashClave(clave),
      intentosClaveInicial: 0,
      debeCambiarClave: true,
    };
    if (existente) {
      const id = ctx.db.normalizeId("users", existente);
      if (!id) throw new Error("Usuario inválido");
      await ctx.db.patch("users", id, datos);
      return `Clave temporal de "${usuario}" restablecida`;
    }
    const userId = await ctx.db.insert("users", { ...datos, nombre });
    const r = await ctx.runMutation(components.authUsername.public.setUsername, { userId, username: usuario });
    if (!r.success) throw new Error(`No se pudo crear el usuario: ${r.userError.error}`);
    return `Admin "${usuario}" creado con clave temporal`;
  },
});
