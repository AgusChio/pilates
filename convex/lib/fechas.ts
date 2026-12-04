// Fechas como strings "YYYY-MM-DD" y horas "HH:MM", en hora de Argentina (UTC-3, sin horario de verano).
// Este módulo no depende de Convex, así que también lo usa el frontend.

const OFFSET_HORAS = -3;

export const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function aFecha(d: Date) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function parse(fecha: string) {
  const [y, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function local(ahora: number) {
  return new Date(ahora + OFFSET_HORAS * 3600_000);
}

export function hoy(ahora = Date.now()) {
  return aFecha(local(ahora));
}

export function sumarDias(fecha: string, dias: number) {
  const d = parse(fecha);
  d.setUTCDate(d.getUTCDate() + dias);
  return aFecha(d);
}

export function sumarMeses(fecha: string, meses: number) {
  const d = parse(fecha);
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + meses);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimo));
  return aFecha(d);
}

export function diaSemana(fecha: string) {
  return parse(fecha).getUTCDay();
}

export function diferenciaDias(desde: string, hasta: string) {
  return Math.round((parse(hasta).getTime() - parse(desde).getTime()) / 86400_000);
}

/** Lunes de la semana de la fecha. */
export function inicioSemana(fecha: string) {
  const dia = diaSemana(fecha);
  return sumarDias(fecha, dia === 0 ? -6 : 1 - dia);
}

/** Timestamp (ms) del inicio de una clase. */
export function timestampClase(fecha: string, hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return parse(fecha).getTime() + (h * 60 + m - OFFSET_HORAS * 60) * 60_000;
}

export function horaFin(hora: string, duracionMin: number) {
  const [h, m] = hora.split(":").map(Number);
  const total = h * 60 + m + duracionMin;
  return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
}

export function formatoFecha(fecha: string) {
  const d = parse(fecha);
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}

export function formatoFechaCorta(fecha: string) {
  const d = parse(fecha);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

export function nombreMes(mes: string) {
  const [y, m] = mes.split("-").map(Number);
  return `${MESES[m - 1]} ${y}`;
}
