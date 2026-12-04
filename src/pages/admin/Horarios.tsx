import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { BedSingle, CalendarClock, Clock, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { DIAS, DIAS_CORTOS, horaFin } from "../../../convex/lib/fechas";
import { Titulo } from "../../components/AppShell";
import { Boton, BotonIcono, Campo, Cargando, Interruptor, Modal, useAccion, useConfirmar, Vacio } from "../../ui";

type Turno = FunctionReturnType<typeof api.turnos.listar>[number];
const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0];

export default function Horarios() {
  const turnos = useQuery(api.turnos.listar);
  const profesores = useQuery(api.profesores.listar);
  const [editando, setEditando] = useState<Turno | "nuevo" | null>(null);

  if (!turnos || !profesores) return <Cargando />;

  return (
    <div>
      <Titulo
        subtitulo="Horarios semanales fijos: cada uno se repite todas las semanas con su profe, duración y camas."
        accion={
          <Boton icono={Plus} onClick={() => setEditando("nuevo")} disabled={profesores.length === 0}>
            Nuevo horario
          </Boton>
        }
      >
        Horarios
      </Titulo>
      {profesores.length === 0 && (
        <p className="mb-4 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          Primero cargá al menos un profe en la sección Profes.
        </p>
      )}
      {turnos.length === 0 ? (
        <Vacio icono={CalendarClock}>Todavía no hay horarios cargados</Vacio>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {ORDEN_DIAS.filter((d) => turnos.some((t) => t.diaSemana === d)).map((d) => (
            <div key={d} className="rounded-3xl border border-borde bg-superficie p-4">
              <h3 className="titulo-display mb-2 px-1 text-lg font-semibold">{DIAS[d]}</h3>
              <ul className="space-y-1">
                {turnos
                  .filter((t) => t.diaSemana === d)
                  .map((t) => (
                    <li key={t._id} className={`flex items-center gap-3 rounded-2xl p-2 transition hover:bg-superficie-2 ${t.activo ? "" : "opacity-50"}`}>
                      <div className="h-10 w-1 rounded-full" style={{ background: t.profesor?.color }} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">
                          {t.nombre}
                          {!t.activo && <span className="ml-2 text-xs font-normal text-suave">inactivo</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 text-xs text-tenue">
                          <span className="flex items-center gap-1 tabular-nums">
                            <Clock className="size-3" />
                            {t.horaInicio} – {horaFin(t.horaInicio, t.duracionMin)}
                          </span>
                          <span className="flex items-center gap-1">
                            <BedSingle className="size-3" />
                            {t.camas} camas
                          </span>
                          <span>{t.profesor?.nombre ?? "Sin profe"}</span>
                        </div>
                      </div>
                      <BotonIcono icono={Pencil} etiqueta="Editar horario" onClick={() => setEditando(t)} />
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {editando && (
        <FormTurno
          turno={editando === "nuevo" ? null : editando}
          profesores={profesores.filter((p) => p.activo || (editando !== "nuevo" && p._id === editando.profesorId))}
          onCerrar={() => setEditando(null)}
        />
      )}
    </div>
  );
}

function FormTurno({
  turno,
  profesores,
  onCerrar,
}: {
  turno: Turno | null;
  profesores: { _id: Id<"profesores">; nombre: string; color: string }[];
  onCerrar: () => void;
}) {
  const crear = useMutation(api.turnos.crear);
  const actualizar = useMutation(api.turnos.actualizar);
  const eliminar = useMutation(api.turnos.eliminar);
  const { ejecutar, cargando } = useAccion();
  const confirmar = useConfirmar();
  const [nombre, setNombre] = useState(turno?.nombre ?? "Pilates Reformer");
  const [profesorId, setProfesorId] = useState<string>(turno?.profesorId ?? profesores[0]?._id ?? "");
  const [dias, setDias] = useState<number[]>(turno ? [turno.diaSemana] : [1]);
  const [horaInicio, setHoraInicio] = useState(turno?.horaInicio ?? "09:00");
  const [duracionMin, setDuracionMin] = useState(turno?.duracionMin ?? 60);
  const [camas, setCamas] = useState(turno?.camas ?? 6);
  const [activo, setActivo] = useState(turno?.activo ?? true);

  function alternarDia(d: number) {
    if (turno) setDias([d]);
    else setDias((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d]));
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const datos = {
      nombre,
      profesorId: profesorId as Id<"profesores">,
      horaInicio,
      duracionMin: Number(duracionMin),
      camas: Number(camas),
      activo,
    };
    const ok = await ejecutar(
      () => (turno ? actualizar({ id: turno._id, diaSemana: dias[0], ...datos }) : crear({ diasSemana: dias, ...datos })),
      turno ? "Horario actualizado" : dias.length > 1 ? `${dias.length} horarios creados` : "Horario creado",
    );
    if (ok) onCerrar();
  }

  return (
    <Modal titulo={turno ? "Editar horario" : "Nuevo horario"} onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-5">
        <Campo label="Nombre de la clase">
          <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Reformer, Mat, Embarazadas..." required />
        </Campo>
        <div>
          <span className="label">Profe</span>
          <div className="flex flex-wrap gap-2">
            {profesores.map((p) => (
              <button
                type="button"
                key={p._id}
                onClick={() => setProfesorId(p._id)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  profesorId === p._id ? "border-marca-500 bg-marca-500/10" : "border-borde hover:border-marca-400/50"
                }`}
              >
                <span className="size-2.5 rounded-full" style={{ background: p.color }} />
                {p.nombre}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="label">{turno ? "Día" : "Días (podés elegir varios)"}</span>
          <div className="grid grid-cols-7 gap-1.5">
            {ORDEN_DIAS.map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => alternarDia(d)}
                className={`rounded-xl py-2 text-sm font-semibold transition ${
                  dias.includes(d) ? "bg-marca-600 text-white dark:bg-marca-500" : "bg-superficie-2 text-tenue hover:text-texto"
                }`}
              >
                {DIAS_CORTOS[d]}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Campo label="Hora inicio">
            <input className="input" type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} required />
          </Campo>
          <Campo label="Duración (min)">
            <input className="input" type="number" min={10} max={300} step={5} value={duracionMin} onChange={(e) => setDuracionMin(Number(e.target.value))} required />
          </Campo>
          <Campo label="Camas">
            <input className="input" type="number" min={1} max={100} value={camas} onChange={(e) => setCamas(Number(e.target.value))} required />
          </Campo>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-tenue">
          <Clock className="size-3.5" />
          De {horaInicio || "--:--"} a {horaInicio && duracionMin ? horaFin(horaInicio, duracionMin) : "--:--"}
        </p>
        <Interruptor activo={activo} onCambiar={setActivo}>
          Activo (visible para reservar)
        </Interruptor>
        <div className="flex justify-between gap-2 border-t border-borde pt-4">
          {turno ? (
            <Boton
              type="button"
              variante="fantasma"
              icono={Trash2}
              className="!text-red-600 dark:!text-red-400"
              disabled={cargando}
              onClick={async () => {
                if (await confirmar({ titulo: "¿Eliminar este horario?", confirmar: "Eliminar", peligro: true })) {
                  if (await ejecutar(() => eliminar({ id: turno._id }), "Horario eliminado")) onCerrar();
                }
              }}
            >
              Eliminar
            </Boton>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Boton type="button" variante="fantasma" onClick={onCerrar}>
              Cancelar
            </Boton>
            <Boton type="submit" icono={Save} cargando={cargando} disabled={dias.length === 0}>
              Guardar
            </Boton>
          </div>
        </div>
      </form>
    </Modal>
  );
}
