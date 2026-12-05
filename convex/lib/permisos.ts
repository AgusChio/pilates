import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";

export async function usuarioActual(ctx: QueryCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) return null;
  return await ctx.db.get("users", userId);
}

export async function requerirUsuario(ctx: QueryCtx) {
  const user = await usuarioActual(ctx);
  if (!user) throw new ConvexError("Tenés que iniciar sesión");
  return user;
}

export async function requerirAdmin(ctx: QueryCtx) {
  const user = await requerirUsuario(ctx);
  if (user.rol !== "admin") throw new ConvexError("Solo para administración");
  return user;
}

/** Admin, o profe activo. Devuelve el profesorId si es profe (los admins ven todo). */
export async function requerirStaff(ctx: QueryCtx) {
  const user = await requerirUsuario(ctx);
  if (user.rol === "admin") return { user, profesorId: null };
  if (user.rol === "profe" && user.profesorId) {
    const profesor = await ctx.db.get("profesores", user.profesorId);
    if (profesor?.activo) return { user, profesorId: profesor._id };
  }
  throw new ConvexError("No tenés permiso para ver esto");
}

export async function requerirClienta(ctx: QueryCtx): Promise<{
  user: Doc<"users">;
  clienta: Doc<"clientas">;
}> {
  const user = await requerirUsuario(ctx);
  const clienta = user.clientaId ? await ctx.db.get("clientas", user.clientaId) : null;
  if (!clienta) throw new ConvexError("El estudio todavía no te dio el alta");
  if (!clienta.activa) throw new ConvexError("Tu cuenta está desactivada, consultá en el estudio");
  return { user, clienta };
}

export const CONFIG_DEFECTO = {
  nombreEstudio: "Pilates Studio",
  horasMinCancelacion: 2,
  diasAnticipacion: 14,
  diasAvisoVencimiento: 5,
  diasGracia: 0,
};

export async function obtenerConfig(ctx: QueryCtx) {
  const config = await ctx.db.query("config").first();
  return config ?? CONFIG_DEFECTO;
}
