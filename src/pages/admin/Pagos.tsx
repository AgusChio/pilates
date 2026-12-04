import { useState } from "react";
import { useQuery } from "convex/react";
import { ChevronLeft, ChevronRight, Download, Plus, Receipt } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { formatoFechaCorta, hoy, nombreMes } from "../../../convex/lib/fechas";
import { pesos } from "../../../convex/lib/util";
import { Titulo } from "../../components/AppShell";
import { Avatar, Boton, BotonIcono, Cargando, METODOS, Tarjeta, Vacio } from "../../ui";
import RegistrarPago from "./RegistrarPago";

function moverMes(mes: string, delta: number) {
  let [y, m] = mes.split("-").map(Number);
  m += delta;
  while (m < 1) { m += 12; y--; }
  while (m > 12) { m -= 12; y++; }
  return `${y}-${String(m).padStart(2, "0")}`;
}

export default function Pagos() {
  const [mes, setMes] = useState(hoy().slice(0, 7));
  const datos = useQuery(api.pagos.delMes, { mes });
  const [registrando, setRegistrando] = useState(false);

  function exportarCsv() {
    if (!datos) return;
    const filas = [
      ["Fecha pago", "Clienta", "DNI", "Plan", "Desde", "Hasta", "Método", "Monto", "Nota"],
      ...datos.pagos.map((p) => [
        p.fechaPago, p.clienta?.nombre ?? "", p.clienta?.dni ?? "", p.planNombre,
        p.desde, p.hasta, METODOS[p.metodo], String(p.monto), p.nota ?? "",
      ]),
    ];
    const csv = filas.map((f) => f.map((c) => `"${c.replace(/"/g, '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `pagos-${mes}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <Titulo
        accion={
          <>
            <Boton variante="secundario" icono={Download} onClick={exportarCsv} disabled={!datos?.pagos.length}>
              Exportar
            </Boton>
            <Boton icono={Plus} onClick={() => setRegistrando(true)}>
              Registrar pago
            </Boton>
          </>
        }
      >
        Pagos
      </Titulo>
      <div className="inline-flex items-center gap-1 rounded-2xl border border-borde bg-superficie p-1">
        <BotonIcono icono={ChevronLeft} etiqueta="Mes anterior" onClick={() => setMes(moverMes(mes, -1))} />
        <span className="min-w-36 text-center text-sm font-semibold capitalize">{nombreMes(mes)}</span>
        <BotonIcono icono={ChevronRight} etiqueta="Mes siguiente" onClick={() => setMes(moverMes(mes, 1))} />
      </div>
      {!datos ? (
        <Cargando />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="col-span-2 rounded-3xl bg-gradient-to-br from-marca-600 to-marca-800 p-5 text-white md:col-span-1">
              <div className="text-xs font-semibold text-white/70">Total del mes</div>
              <div className="titulo-display mt-1 text-3xl font-semibold tabular-nums">{pesos(datos.total)}</div>
              <div className="text-xs text-white/70">{datos.pagos.length} pagos</div>
            </div>
            {Object.entries(datos.porMetodo).map(([m, total]) => (
              <Tarjeta key={m}>
                <div className="text-xs font-semibold text-tenue">{METODOS[m as keyof typeof METODOS]}</div>
                <div className="titulo-display mt-1 text-2xl font-semibold tabular-nums">{pesos(total)}</div>
              </Tarjeta>
            ))}
          </div>
          {datos.pagos.length === 0 ? (
            <Vacio icono={Receipt}>No hay pagos en este mes</Vacio>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-borde bg-superficie">
              <ul className="divide-y divide-borde">
                {datos.pagos.map((p) => (
                  <li key={p._id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <Avatar nombre={p.clienta?.nombre ?? "?"} tamano="size-9" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{p.clienta?.nombre ?? "—"}</div>
                      <div className="text-xs text-tenue">
                        {formatoFechaCorta(p.fechaPago)} · {p.planNombre} · {METODOS[p.metodo]}
                        <span className="hidden sm:inline">
                          {" "}· cubre {formatoFechaCorta(p.desde)} al {formatoFechaCorta(p.hasta)}
                        </span>
                      </div>
                    </div>
                    <span className="font-bold tabular-nums">{pesos(p.monto)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      {registrando && <RegistrarPago onCerrar={() => setRegistrando(false)} />}
    </div>
  );
}
