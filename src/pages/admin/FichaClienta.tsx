import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  CalendarCheck,
  KeyRound,
  NotebookPen,
  Pencil,
  Receipt,
  Save,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCheck,
  UserX,
  Wallet,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { formatoFechaCorta } from "../../../convex/lib/fechas";
import { pesos, plural } from "../../../convex/lib/util";
import { LinkWhatsApp } from "../../components/WhatsApp";
import {
  Avatar,
  Boton,
  BotonIcono,
  Campo,
  Cargando,
  EstadoBadge,
  Etiqueta,
  METODOS,
  Modal,
  useAccion,
  useConfirmar,
  Vacio,
} from "../../ui";
import RegistrarPago from "./RegistrarPago";

const ESTILO_RESERVA = {
  confirmada: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  presente: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  ausente: "bg-red-500/10 text-red-700 dark:text-red-400",
  cancelada: "bg-superficie-2 text-suave line-through",
};

export default function FichaClienta({ id, onCerrar }: { id: Id<"clientas">; onCerrar: () => void }) {
  const c = useQuery(api.clientas.detalle, { id });
  const eliminarPago = useMutation(api.pagos.eliminar);
  const cambiarActiva = useMutation(api.clientas.cambiarActiva);
  const blanquear = useMutation(api.usuarios.blanquearContrasena);
  const crearAcceso = useMutation(api.clientas.crearAcceso);
  const cambiarAdmin = useMutation(api.usuarios.cambiarAdmin);
  const { ejecutar, cargando } = useAccion();
  const confirmar = useConfirmar();
  const [editando, setEditando] = useState(false);
  const [pagando, setPagando] = useState(false);
  const [nuevaClave, setNuevaClave] = useState("");

  if (c === null) return null;

  return (
    <>
      <Modal titulo={c?.nombre ?? "Clienta"} subtitulo={c && `DNI ${c.dni}`} onCerrar={onCerrar} ancho="max-w-3xl">
        {!c ? (
          <Cargando />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 rounded-3xl bg-superficie-2 p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-4">
              <Avatar nombre={c.nombre} tamano="size-14" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <EstadoBadge estado={c.estado} />
                  {!c.activa && <Etiqueta>Inactiva</Etiqueta>}
                  {c.rolUsuario === "admin" && <Etiqueta className="!bg-marca-500/10 !text-acento">Admin</Etiqueta>}
                  {!c.userId && <Etiqueta>Sin cuenta todavía</Etiqueta>}
                </div>
                <div className="text-sm text-tenue">
                  {c.vencimiento ? (
                    <>
                      Cubierta hasta el <b className="text-texto">{formatoFechaCorta(c.vencimiento)}</b>
                      {c.plan && ` · ${c.plan.nombre}`}
                    </>
                  ) : (
                    "Sin pagos registrados"
                  )}
                </div>
                <div className="text-xs text-suave">
                  Últimas reservas: {plural(c.asistencias, "presente", "presentes")} · {plural(c.ausencias, "ausente", "ausentes")}
                </div>
              </div>
              </div>
              <LinkWhatsApp telefono={c.telefono} mensaje={`Hola ${c.nombre.split(" ")[0]}!`} />
            </div>

            {c.notas && (
              <div className="flex items-start gap-2 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
                <NotebookPen className="mt-0.5 size-4 shrink-0" />
                {c.notas}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Boton icono={Wallet} onClick={() => setPagando(true)}>
                Registrar pago
              </Boton>
              <Boton variante="secundario" icono={Pencil} onClick={() => setEditando(true)}>
                Editar datos
              </Boton>
            </div>

            <section>
              <h4 className="mb-2 flex items-center gap-2 font-semibold">
                <Receipt className="size-4 text-acento" />
                Pagos
              </h4>
              {c.pagos.length === 0 ? (
                <Vacio>Sin pagos registrados</Vacio>
              ) : (
                <ul className="divide-y divide-borde overflow-hidden rounded-2xl border border-borde">
                  {c.pagos.map((p) => (
                    <li key={p._id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">
                          {p.planNombre} <span className="tabular-nums text-tenue">· {pesos(p.monto)}</span>
                        </div>
                        <div className="text-xs text-suave">
                          Cubre {formatoFechaCorta(p.desde)} al {formatoFechaCorta(p.hasta)} · pagó el {formatoFechaCorta(p.fechaPago)} · {METODOS[p.metodo]}
                          {p.nota && ` · ${p.nota}`}
                        </div>
                      </div>
                      <BotonIcono
                        icono={Trash2}
                        etiqueta="Eliminar pago"
                        disabled={cargando}
                        onClick={async () => {
                          if (await confirmar({ titulo: "¿Eliminar este pago?", mensaje: "El vencimiento de la clienta se recalcula.", confirmar: "Eliminar", peligro: true })) {
                            void ejecutar(() => eliminarPago({ id: p._id }), "Pago eliminado");
                          }
                        }}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h4 className="mb-2 flex items-center gap-2 font-semibold">
                <CalendarCheck className="size-4 text-acento" />
                Reservas recientes
              </h4>
              {c.reservas.length === 0 ? (
                <Vacio>Sin reservas</Vacio>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {c.reservas.map((r) => (
                    <span key={r._id} className={`rounded-lg px-2 py-1 text-xs font-medium tabular-nums ${ESTILO_RESERVA[r.estado]}`}>
                      {formatoFechaCorta(r.fecha).slice(0, 5)} {r.turno?.horaInicio} {r.turno?.nombre}
                    </span>
                  ))}
                </div>
              )}
            </section>

            <section className="grid gap-4 border-t border-borde pt-5 md:grid-cols-2">
              {!c.userId && (
                <Campo label="Crear su acceso" ayuda="El usuario es el DNI. Con esta clave entra por primera vez.">
                  <div className="flex gap-2">
                    <input className="input" autoComplete="off" value={nuevaClave} onChange={(e) => setNuevaClave(e.target.value)} />
                    <Boton
                      variante="secundario"
                      icono={KeyRound}
                      disabled={cargando || nuevaClave.trim().length < 4}
                      onClick={async () => {
                        if (await ejecutar(() => crearAcceso({ id: c._id, clave: nuevaClave }), "Cuenta creada. Pasale el DNI y la clave.")) {
                          setNuevaClave("");
                        }
                      }}
                    >
                      Crear
                    </Boton>
                  </div>
                </Campo>
              )}
              {c.userId && (
                <Campo label="Dar clave temporal" ayuda="Si se la olvidó. Al entrar con esta clave va a tener que elegir una nueva.">
                  <div className="flex gap-2">
                    <input className="input" value={nuevaClave} onChange={(e) => setNuevaClave(e.target.value)} />
                    <Boton
                      variante="secundario"
                      icono={KeyRound}
                      disabled={cargando || !nuevaClave}
                      onClick={async () => {
                        if (await ejecutar(() => blanquear({ userId: c.userId!, nueva: nuevaClave }), "Clave temporal asignada. Pasásela a la clienta.")) {
                          setNuevaClave("");
                        }
                      }}
                    >
                      Guardar
                    </Boton>
                  </div>
                </Campo>
              )}
              <div className="flex flex-wrap items-end gap-2">
                <Boton
                  variante="secundario"
                  icono={c.activa ? UserX : UserCheck}
                  disabled={cargando}
                  onClick={() => ejecutar(() => cambiarActiva({ id: c._id, activa: !c.activa }), c.activa ? "Clienta desactivada" : "Clienta activada")}
                >
                  {c.activa ? "Desactivar" : "Reactivar"}
                </Boton>
                {c.userId && (
                  <Boton
                    variante="fantasma"
                    icono={c.rolUsuario === "admin" ? ShieldOff : ShieldCheck}
                    disabled={cargando}
                    onClick={async () => {
                      const admin = c.rolUsuario !== "admin";
                      const ok = await confirmar({
                        titulo: admin ? "¿Darle acceso de administración?" : "¿Quitarle el acceso de administración?",
                        mensaje: admin ? "Va a poder ver y modificar todo: clientas, pagos y horarios." : undefined,
                        confirmar: admin ? "Hacer admin" : "Quitar acceso",
                        peligro: admin,
                      });
                      if (ok) void ejecutar(() => cambiarAdmin({ userId: c.userId!, admin }), "Rol actualizado");
                    }}
                  >
                    {c.rolUsuario === "admin" ? "Quitar admin" : "Hacer admin"}
                  </Boton>
                )}
              </div>
            </section>
          </div>
        )}
      </Modal>
      {editando && c && <FormClienta clienta={c} onCerrar={() => setEditando(false)} />}
      {pagando && c && <RegistrarPago clientaId={c._id} onCerrar={() => setPagando(false)} />}
    </>
  );
}

export function FormClienta({
  clienta,
  onCerrar,
}: {
  clienta?: { _id: Id<"clientas">; nombre: string; telefono: string; dni: string; notas?: string; userId?: Id<"users"> };
  onCerrar: (creada?: Id<"clientas">) => void;
}) {
  const crear = useMutation(api.clientas.crear);
  const actualizar = useMutation(api.clientas.actualizar);
  const { ejecutar, cargando } = useAccion();
  const [nombre, setNombre] = useState(clienta?.nombre ?? "");
  const [telefono, setTelefono] = useState(clienta?.telefono ?? "");
  const [dni, setDni] = useState(clienta?.dni ?? "");
  const [notas, setNotas] = useState(clienta?.notas ?? "");
  const [clave, setClave] = useState("");

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const datos = { nombre, telefono, dni, notas: notas.trim() || undefined };
    let creada: Id<"clientas"> | undefined;
    const ok = await ejecutar(async () => {
      if (clienta) await actualizar({ id: clienta._id, ...datos });
      else creada = await crear({ ...datos, clave });
    }, clienta ? "Datos guardados" : "Clienta creada. Entra con su DNI y esa clave.");
    if (ok) onCerrar(creada);
  }

  return (
    <Modal titulo={clienta ? "Editar clienta" : "Nueva clienta"} onCerrar={() => onCerrar()}>
      <form onSubmit={enviar} className="space-y-4">
        <Campo label="Nombre y apellido">
          <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
        </Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="DNI" ayuda={clienta ? undefined : "Es el usuario con el que entra"}>
            <input className="input" inputMode="numeric" value={dni} onChange={(e) => setDni(e.target.value)} required disabled={!!clienta?.userId} />
          </Campo>
          <Campo label="Teléfono">
            <input className="input" value={telefono} onChange={(e) => setTelefono(e.target.value)} required />
          </Campo>
        </div>
        {!clienta && (
          <Campo label="Clave temporal" ayuda="Se la pasás a la clienta. Al entrar, el sistema le pide que elija su contraseña.">
            <input className="input" autoComplete="off" value={clave} onChange={(e) => setClave(e.target.value)} required minLength={4} />
          </Campo>
        )}
        <Campo label="Notas (lesiones, observaciones)" ayuda="Las ven también los profes en sus clases.">
          <textarea className="input" rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </Campo>
        <div className="flex justify-end gap-2">
          <Boton type="button" variante="fantasma" onClick={() => onCerrar()}>
            Cancelar
          </Boton>
          <Boton type="submit" icono={Save} cargando={cargando}>
            Guardar
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
