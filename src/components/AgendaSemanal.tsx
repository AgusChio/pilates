import { useState } from "react";
import { useQuery } from "convex/react";
import { Ban, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { DIAS_CORTOS, diaSemana, formatoFechaCorta, hoy, inicioSemana, sumarDias } from "../../convex/lib/fechas";
import { Boton, BotonIcono, Cargando } from "../ui";
import { Titulo } from "./AppShell";
import DetalleClase from "./DetalleClase";

export default function AgendaSemanal({ esAdmin }: { esAdmin: boolean }) {
  const [lunes, setLunes] = useState(() => inicioSemana(hoy()));
  const dias = useQuery(api.agenda.dias, { desde: lunes, cantidad: 7 });
  const [clase, setClase] = useState<{ turnoId: Id<"turnos">; fecha: string } | null>(null);
  const fechaHoy = hoy();

  return (
    <div>
      <Titulo
        subtitulo={`Semana del ${formatoFechaCorta(lunes)} al ${formatoFechaCorta(sumarDias(lunes, 6))}`}
        accion={
          <div className="flex items-center gap-1 rounded-2xl border border-borde bg-superficie p-1">
            <BotonIcono icono={ChevronLeft} etiqueta="Semana anterior" onClick={() => setLunes(sumarDias(lunes, -7))} />
            <Boton chico variante="fantasma" onClick={() => setLunes(inicioSemana(hoy()))}>
              Hoy
            </Boton>
            <BotonIcono icono={ChevronRight} etiqueta="Semana siguiente" onClick={() => setLunes(sumarDias(lunes, 7))} />
          </div>
        }
      >
        {esAdmin ? "Agenda" : "Mis clases"}
      </Titulo>

      {!dias ? (
        <Cargando />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {dias.map((d) => {
            const esHoy = d.fecha === fechaHoy;
            return (
              <div
                key={d.fecha}
                className={`rounded-3xl border p-2.5 ${esHoy ? "border-marca-400/60 bg-marca-500/5" : "border-borde bg-superficie"}`}
              >
                <div className="mb-2.5 flex items-baseline justify-between px-1.5 pt-1">
                  <span className={`text-sm font-bold ${esHoy ? "text-acento" : ""}`}>{DIAS_CORTOS[diaSemana(d.fecha)]}</span>
                  <span className="text-xs tabular-nums text-suave">{formatoFechaCorta(d.fecha).slice(0, 5)}</span>
                </div>
                <div className="space-y-2">
                  {d.clases.length === 0 && <p className="px-1.5 pb-1 text-xs text-suave">Sin clases</p>}
                  {d.clases.map((c) => (
                    <button
                      key={c.turnoId}
                      onClick={() => setClase({ turnoId: c.turnoId, fecha: c.fecha })}
                      className={`group w-full rounded-2xl border border-borde bg-superficie p-2.5 text-left text-xs transition hover:-translate-y-0.5 hover:border-marca-400/50 hover:shadow-md ${
                        c.pasada || c.suspendida ? "opacity-55" : ""
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 shrink-0 rounded-full" style={{ background: c.profesor?.color ?? "#999" }} />
                        <span className="font-bold tabular-nums">{c.horaInicio}</span>
                        <span className="text-suave">– {c.horaFin}</span>
                      </div>
                      <div className="mt-1 font-semibold leading-snug">{c.nombre}</div>
                      <div className="mt-1.5 flex items-center justify-between gap-1 text-tenue">
                        <span className="truncate">{c.profesor?.nombre}</span>
                        {c.suspendida ? (
                          <Ban className="size-3.5 text-red-500" />
                        ) : (
                          <span
                            className={`rounded-full px-1.5 py-0.5 font-bold tabular-nums ${
                              c.libres === 0 ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            }`}
                          >
                            {c.ocupadas}/{c.camas}
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-5 text-xs text-tenue">
        {esAdmin
          ? "Tocá una clase para ver quiénes reservaron, tomar asistencia, agregar clientas o suspenderla."
          : "Tocá una clase para ver a tus alumnas, escribirles por WhatsApp y tomar asistencia."}
      </p>
      {clase && <DetalleClase {...clase} esAdmin={esAdmin} onCerrar={() => setClase(null)} />}
    </div>
  );
}
