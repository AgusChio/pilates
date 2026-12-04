import type { FunctionReturnType } from "convex/server";
import type { api } from "../convex/_generated/api";

export type Yo = NonNullable<FunctionReturnType<typeof api.usuarios.yo>>;
export type ClaseDelDia = FunctionReturnType<typeof api.agenda.dias>[number]["clases"][number];
