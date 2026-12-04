/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as agenda from "../agenda.js";
import type * as auth from "../auth.js";
import type * as clientas from "../clientas.js";
import type * as config from "../config.js";
import type * as lib_claves from "../lib/claves.js";
import type * as lib_fechas from "../lib/fechas.js";
import type * as lib_mensualidad from "../lib/mensualidad.js";
import type * as lib_permisos from "../lib/permisos.js";
import type * as lib_util from "../lib/util.js";
import type * as pagos from "../pagos.js";
import type * as panel from "../panel.js";
import type * as planes from "../planes.js";
import type * as profesores from "../profesores.js";
import type * as turnos from "../turnos.js";
import type * as usuarios from "../usuarios.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  agenda: typeof agenda;
  auth: typeof auth;
  clientas: typeof clientas;
  config: typeof config;
  "lib/claves": typeof lib_claves;
  "lib/fechas": typeof lib_fechas;
  "lib/mensualidad": typeof lib_mensualidad;
  "lib/permisos": typeof lib_permisos;
  "lib/util": typeof lib_util;
  pagos: typeof pagos;
  panel: typeof panel;
  planes: typeof planes;
  profesores: typeof profesores;
  turnos: typeof turnos;
  usuarios: typeof usuarios;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
};
