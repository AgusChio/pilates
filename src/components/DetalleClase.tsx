import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Ban, Check, CircleSlash, Clock, NotebookPen, RotateCcw, UserMinus, UserX } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { formatoFecha } from "../../convex/lib/fechas";
import SelectorClienta from "./SelectorClienta";
import { LinkWhatsApp } from "./WhatsApp";
import { Avatar, Boton, BotonIcono, Cargando, Modal, Ocupacion, useAccion, useConfirmar, Vacio } from "../ui";

/** Detalle de una clase en una fecha. Los profes ven a sus alumnas y toman asistencia; el admin además gestiona la clase. */
export default function DetalleClase({
  turnoId,
  fecha,
  esAdmin,
  onCerrar,
}: {
  turnoId: Id<"turnos">;
  fecha: string;
  esAdmin: boolean;
  onCerrar: () => void;
}) {
  const d = useQuery(api.agenda.detalleClase, { turnoId, fecha });
  const agregar = useMutation(api.agenda.agregarClienta);
  const marcar = useMutation(api.agenda.marcarAsistencia);
  const cancelar = useMutation(api.agenda.cancelar);
  const suspender = useMutation(api.agenda.suspender);
  const reactivar = useMutation(api.agenda.reactivar);
  const { ejecutar, cargando } = useAccion();
  const confirmar = useConfirmar();
  const [motivo, setMotivo] = useState("");
  const [suspendiendo, setSuspendiendo] = useState(false);

  if (d === null) return null;
  const activas = d?.reservas.filter((r) => r.estado !== "cancelada") ?? [];
  const canceladas = d?.reservas.filter((r) => r.estado === "cancelada") ?? [];

  return (
    <Modal
      titulo={d ? d.turno.nombre : "Clase"}
      subtitulo={
        d && (
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{formatoFecha(fecha)}</span>
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" />
              {d.turno.horaInicio} a {d.horaFin}
            </span>
            {d.profesor && (
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: d.profesor.color }} />
                {d.profesor.nombre}
              </span>
            )}
          </span>
        )
      }
      onCerrar={onCerrar}
      ancho="max-w-2xl"
    >
      {!d ? (
        <Cargando />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-2xl bg-superficie-2 px-4 py-3">
            <span className="text-sm font-semibold">
              {activas.length} de {d.turno.camas} camas ocupadas
            </span>
            <Ocupacion ocupadas={activas.length} camas={d.turno.camas} ancho="w-24" />
          </div>

          {d.suspension ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-400">
              <span className="flex items-center gap-2">
                <Ban className="size-4" />
                Clase suspendida{d.suspension.motivo ? `: ${d.suspension.motivo}` : ""}
              </span>
              {esAdmin && (
                <Boton chico variante="secundario" icono={RotateCcw} onClick={() => ejecutar(() => reactivar({ turnoId, fecha }), "Clase reactivada")}>
                  Reactivar
                </Boton>
              )}
            </div>
          ) : (
            esAdmin && (
              <div>
                <span className="label">Agregar clienta a esta clase</span>
                <SelectorClienta
                  excluir={activas.map((r) => r.clientaId)}
                  onElegir={(clientaId) => ejecutar(() => agregar({ turnoId, fecha, clientaId }), "Clienta agregada")}
                />
              </div>
            )
          )}

          {activas.length === 0 ? (
            <Vacio icono={UserX}>Nadie reservó todavía</Vacio>
          ) : (
            <ul className="divide-y divide-borde overflow-hidden rounded-2xl border border-borde">
              {activas.map((r) => {
                const c = r.clienta;
                const primerNombre = c?.nombre.split(" ")[0] ?? "";
                return (
                  <li key={r._id} className="flex flex-wrap items-center gap-3 p-3.5">
                    <Avatar nombre={c?.nombre ?? "?"} />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{c?.nombre}</div>
                      {c && !c.cubierta && (
                        <div className="text-xs font-medium text-red-600 dark:text-red-400">Su cuota no cubre esta fecha</div>
                      )}
                      {c?.notas && (
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
                          <NotebookPen className="size-3" />
                          {c.notas}
                        </div>
                      )}
                    </div>
                    {c?.telefono && (
                      <LinkWhatsApp
                        chico
                        telefono={c.telefono}
                        mensaje={`Hola ${primerNombre}! Te escribo por la clase de ${d.turno.nombre} del ${formatoFecha(fecha).toLowerCase()} a las ${d.turno.horaInicio}.`}
                      />
                    )}
                    <div className="flex items-center gap-1">
                      <Boton
                        chico
                        icono={Check}
                        variante={r.estado === "presente" ? "primario" : "secundario"}
                        aria-pressed={r.estado === "presente"}
                        disabled={cargando}
                        onClick={() => ejecutar(() => marcar({ reservaId: r._id, estado: r.estado === "presente" ? "confirmada" : "presente" }))}
                      >
                        Presente
                      </Boton>
                      <Boton
                        chico
                        icono={CircleSlash}
                        variante={r.estado === "ausente" ? "peligro" : "secundario"}
                        aria-pressed={r.estado === "ausente"}
                        disabled={cargando}
                        onClick={() => ejecutar(() => marcar({ reservaId: r._id, estado: r.estado === "ausente" ? "confirmada" : "ausente" }))}
                      >
                        Ausente
                      </Boton>
                      {esAdmin && (
                        <BotonIcono
                          icono={UserMinus}
                          etiqueta="Quitar de la clase"
                          disabled={cargando}
                          onClick={() => ejecutar(() => cancelar({ reservaId: r._id }), "Reserva cancelada")}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {canceladas.length > 0 && (
            <p className="text-xs text-suave">Cancelaron: {canceladas.map((r) => r.clienta?.nombre).join(", ")}</p>
          )}

          {esAdmin && !d.suspension && (
            <div className="border-t border-borde pt-4">
              {suspendiendo ? (
                <div className="space-y-3">
                  <input className="input" placeholder="Motivo (opcional), por ejemplo: feriado" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
                  <div className="flex gap-2">
                    <Boton
                      variante="peligro"
                      icono={Ban}
                      cargando={cargando}
                      onClick={async () => {
                        const ok = await confirmar({
                          titulo: "¿Suspender la clase?",
                          mensaje: "Se cancelan las reservas de este día. Las clientas lo van a ver en la app.",
                          confirmar: "Suspender",
                          peligro: true,
                        });
                        if (ok && (await ejecutar(() => suspender({ turnoId, fecha, motivo: motivo || undefined }), "Clase suspendida"))) {
                          setSuspendiendo(false);
                        }
                      }}
                    >
                      Suspender
                    </Boton>
                    <Boton variante="fantasma" onClick={() => setSuspendiendo(false)}>
                      Volver
                    </Boton>
                  </div>
                </div>
              ) : (
                <Boton variante="fantasma" icono={Ban} onClick={() => setSuspendiendo(true)}>
                  Suspender solo este día
                </Boton>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
