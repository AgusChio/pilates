// Sin dependencias de Convex: lo usa también el frontend.

export function normalizarDni(dni: string) {
  return dni.replace(/[.\s-]/g, "");
}

export function linkWhatsApp(telefono: string, mensaje: string) {
  let numero = telefono.replace(/\D/g, "");
  if (!numero.startsWith("54")) numero = "549" + numero.replace(/^0/, "").replace(/^15/, "");
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export function plural(n: number, uno: string, varios: string) {
  return `${n} ${n === 1 ? uno : varios}`;
}

export function pesos(monto: number) {
  return monto.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
}
