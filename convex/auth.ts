import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";
import type { TokenBundle } from "@convex-dev/auth/react";
import { v, type ObjectType, type PropertyValidators } from "convex/values";
import type { RegisteredMutation } from "convex/server";
import { components, internal } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

// El alta pública no se exporta: las cuentas las crea el admin.
const password = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername,
}).attachUserCallbacks({ createUser: internal.usuarios.crearUsuario });
export const { signInWithUsernamePassword, changePassword } = password;

// `bindMethod` existe en Convex Auth pero sus tipos no se publican (API interna), por eso se declaran acá.
type CtxMetodo = MutationCtx & {
  convexAuth: {
    completeSignIn(args: { userId: string; profile: Record<string, never>; authenticatedBy: object }): Promise<TokenBundle>;
  };
};
type BindMethod = (opciones: { name: string; createUser: typeof internal.usuarios.crearUsuario }) => {
  authMutation: <Args extends PropertyValidators, Resultado>(definicion: {
    args: Args;
    handler: (ctx: CtxMetodo, args: ObjectType<Args>) => Promise<Resultado>;
  }) => RegisteredMutation<"public", ObjectType<Args>, Promise<Resultado>>;
};

// Ingreso con clave temporal (puede ser más corta que el mínimo del componente de contraseñas).
// Solo sirve mientras la cuenta tiene `debeCambiarClave`; la app obliga a elegir una contraseña real enseguida.
const claveTemporal = (auth as unknown as { bindMethod: BindMethod }).bindMethod({
  name: "claveTemporal",
  createUser: internal.usuarios.crearUsuario,
});

export const signInConClaveTemporal = claveTemporal.authMutation({
  args: { username: v.string(), clave: v.string() },
  handler: async (ctx, { username, clave }) => {
    const userId = await ctx.runQuery(components.authUsername.public.getUserIdByUsername, {
      username,
    });
    if (userId === null) return { status: "error" as const, error: "INVALID_CREDENTIALS" as const };
    const resultado = await ctx.runMutation(internal.usuarios.verificarClaveTemporal, {
      userId,
      clave,
    });
    if (resultado === "bloqueada") return { status: "error" as const, error: "BLOQUEADA" as const };
    if (resultado !== "ok") return { status: "error" as const, error: "INVALID_CREDENTIALS" as const };
    const tokens = await ctx.convexAuth.completeSignIn({
      userId,
      profile: {},
      authenticatedBy: components.authPassword,
    });
    return { status: "complete" as const, tokens };
  },
});
