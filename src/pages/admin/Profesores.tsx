import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Check, GraduationCap, KeyRound, Link2, Plus, Save, Trash2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { Titulo } from "../../components/AppShell";
import { LinkWhatsApp } from "../../components/WhatsApp";
import { Avatar, Boton, Campo, Cargando, Etiqueta, Interruptor, Modal, useAccion, useConfirmar, Vacio } from "../../ui";

const COLORES = ["#b96e55", "#6d9c8a", "#7c83c9", "#c9a050", "#c46a9b", "#5a9bc4", "#8a8580"];

export default function Profesores() {
  const profesores = useQuery(api.profesores.listar);
  const [editando, setEditando] = useState<Doc<"profesores"> | "nuevo" | null>(null);
  if (!profesores) return <Cargando />;
  return (
    <div>
      <Titulo
        subtitulo="Al crear un profe le das el DNI y una clave. Con eso entra a ver sus clases y alumnas."
        accion={
          <Boton icono={Plus} onClick={() => setEditando("nuevo")}>
            Nuevo profe
          </Boton>
        }
      >
        Profes
      </Titulo>
      {profesores.length === 0 ? (
        <Vacio icono={GraduationCap}>Cargá a los profes que dan las clases</Vacio>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {profesores.map((p) => (
            <div
              key={p._id}
              onClick={() => setEditando(p)}
              className={`cursor-pointer rounded-3xl border border-borde bg-superficie p-5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/5 ${p.activo ? "" : "opacity-50"}`}
            >
              <div className="flex items-center gap-3">
                <Avatar nombre={p.nombre} color={p.color} tamano="size-12" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{p.nombre}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {p.userId ? (
                      <Etiqueta className="!bg-emerald-500/10 !text-emerald-700 dark:!text-emerald-400">
                        <Check className="size-3" />
                        Con acceso
                      </Etiqueta>
                    ) : p.dni ? (
                      <Etiqueta>Falta que cree su cuenta</Etiqueta>
                    ) : (
                      <Etiqueta>Sin DNI cargado</Etiqueta>
                    )}
                    {!p.activo && <Etiqueta>Inactivo</Etiqueta>}
                  </div>
                </div>
              </div>
              {p.telefono && (
                <div className="mt-4">
                  <LinkWhatsApp chico telefono={p.telefono} mensaje={`Hola ${p.nombre.split(" ")[0]}!`} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {editando && <FormProfesor profesor={editando === "nuevo" ? null : editando} onCerrar={() => setEditando(null)} />}
    </div>
  );
}

function FormProfesor({ profesor, onCerrar }: { profesor: Doc<"profesores"> | null; onCerrar: () => void }) {
  const guardar = useMutation(api.profesores.guardar);
  const eliminar = useMutation(api.profesores.eliminar);
  const blanquear = useMutation(api.usuarios.blanquearContrasena);
  const { ejecutar, cargando } = useAccion();
  const confirmar = useConfirmar();
  const [nombre, setNombre] = useState(profesor?.nombre ?? "");
  const [telefono, setTelefono] = useState(profesor?.telefono ?? "");
  const [dni, setDni] = useState(profesor?.dni ?? "");
  const [color, setColor] = useState(profesor?.color ?? COLORES[0]);
  const [activo, setActivo] = useState(profesor?.activo ?? true);
  const [nuevaClave, setNuevaClave] = useState("");
  const [clave, setClave] = useState("");

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const ok = await ejecutar(
      () =>
        guardar({
          id: profesor?._id,
          nombre: nombre.trim(),
          telefono: telefono.trim() || undefined,
          dni: dni.trim() || undefined,
          color,
          activo,
          clave: profesor?.userId ? undefined : clave.trim() || undefined,
        }),
      "Profe guardado",
    );
    if (ok) onCerrar();
  }

  return (
    <Modal titulo={profesor ? "Editar profe" : "Nuevo profe"} onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-4">
        <Campo label="Nombre">
          <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
        </Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="DNI" ayuda={profesor?.userId ? undefined : "Es el usuario con el que entra"}>
            <input className="input" inputMode="numeric" value={dni} onChange={(e) => setDni(e.target.value)} disabled={!!profesor?.userId} required={!profesor} />
          </Campo>
          <Campo label="Teléfono">
            <input className="input" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
          </Campo>
        </div>
        {!profesor?.userId && (
          <Campo label="Clave temporal" ayuda="Se la pasás al profe. Al entrar, elige su contraseña.">
            <input className="input" autoComplete="off" value={clave} onChange={(e) => setClave(e.target.value)} required={!profesor} minLength={4} />
          </Campo>
        )}
        <div className="flex items-start gap-2 rounded-2xl bg-superficie-2 px-4 py-3 text-xs text-tenue">
          <Link2 className="mt-0.5 size-3.5 shrink-0" />
          {profesor?.userId
            ? "Ya tiene su cuenta. Entra con su DNI y ve sus clases y alumnas."
            : "Al guardar se crea la cuenta. Nadie puede registrarse solo."}
        </div>
        <div>
          <span className="label">Color en la agenda</span>
          <div className="flex gap-2">
            {COLORES.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColor(c)}
                aria-label={`Color ${c}`}
                className={`flex size-9 items-center justify-center rounded-full transition ${color === c ? "scale-110 ring-2 ring-texto ring-offset-2 ring-offset-superficie" : ""}`}
                style={{ background: c }}
              >
                {color === c && <Check className="size-4 text-white" />}
              </button>
            ))}
          </div>
        </div>
        <Interruptor activo={activo} onCambiar={setActivo}>
          Activo
        </Interruptor>

        {profesor?.userId && (
          <Campo label="Dar clave temporal" ayuda="Si se olvidó la suya. Al entrar con esta clave va a tener que elegir una nueva.">
            <div className="flex gap-2">
              <input className="input" value={nuevaClave} onChange={(e) => setNuevaClave(e.target.value)} />
              <Boton
                type="button"
                variante="secundario"
                icono={KeyRound}
                disabled={cargando || !nuevaClave}
                onClick={async () => {
                  if (await ejecutar(() => blanquear({ userId: profesor.userId!, nueva: nuevaClave }), "Clave temporal asignada")) setNuevaClave("");
                }}
              >
                Guardar
              </Boton>
            </div>
          </Campo>
        )}

        <div className="flex justify-between border-t border-borde pt-4">
          {profesor ? (
            <Boton
              type="button"
              variante="fantasma"
              icono={Trash2}
              className="!text-red-600 dark:!text-red-400"
              onClick={async () => {
                if (await confirmar({ titulo: "¿Eliminar profe?", mensaje: "Si tiene cuenta, pierde el acceso de profe.", confirmar: "Eliminar", peligro: true })) {
                  if (await ejecutar(() => eliminar({ id: profesor._id }), "Profe eliminado")) onCerrar();
                }
              }}
            >
              Eliminar
            </Boton>
          ) : (
            <span />
          )}
          <Boton type="submit" icono={Save} cargando={cargando}>
            Guardar
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
