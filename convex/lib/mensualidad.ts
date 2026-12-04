import { diferenciaDias } from "./fechas";

export type EstadoMensualidad = "al_dia" | "por_vencer" | "vencida" | "sin_pago";

export function estadoMensualidad(
  vencimiento: string | undefined,
  hoy: string,
  diasAviso: number,
): { estado: EstadoMensualidad; diasRestantes: number | null } {
  if (!vencimiento) return { estado: "sin_pago", diasRestantes: null };
  const diasRestantes = diferenciaDias(hoy, vencimiento);
  if (diasRestantes < 0) return { estado: "vencida", diasRestantes };
  if (diasRestantes <= diasAviso) return { estado: "por_vencer", diasRestantes };
  return { estado: "al_dia", diasRestantes };
}
