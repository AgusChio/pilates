import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { CalendarRange, Infinity as Libre, Plus, Save, Tag, Trash2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { pesos, plural } from "../../../convex/lib/util";
import { Titulo } from "../../components/AppShell";
import { Boton, Campo, Cargando, Etiqueta, Interruptor, Modal, useAccion, useConfirmar, Vacio } from "../../ui";

export default function Planes() {
  const planes = useQuery(api.planes.listar);
  const [editando, setEditando] = useState<Doc<"planes"> | "nuevo" | null>(null);
  if (!planes) return <Cargando />;
  return (
    <div>
      <Titulo
        subtitulo="El precio mensual y cuántas clases por semana puede reservar cada clienta."
        accion={
          <Boton icono={Plus} onClick={() => setEditando("nuevo")}>
            Nuevo plan
          </Boton>
        }
      >
        Planes y precios
      </Titulo>
      {planes.length === 0 ? (
        <Vacio icono={Tag}>Creá tus planes, por ejemplo "2 veces por semana" o "Libre"</Vacio>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {planes.map((p) => {
            const Icono = p.clasesPorSemana ? CalendarRange : Libre;
            return (
              <button
                key={p._id}
                onClick={() => setEditando(p)}
                className={`rounded-3xl border border-borde bg-superficie p-6 text-left transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/5 ${p.activo ? "" : "opacity-50"}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex size-10 items-center justify-center rounded-2xl bg-marca-500/10 text-acento">
                    <Icono className="size-5" />
                  </div>
                  {!p.activo && <Etiqueta>Inactivo</Etiqueta>}
                </div>
                <div className="mt-4 font-semibold">{p.nombre}</div>
                <div className="titulo-display mt-1 text-3xl font-semibold tabular-nums">
                  {pesos(p.precio)}
                  <span className="font-sans text-sm font-medium text-suave"> /mes</span>
                </div>
                <div className="mt-1 text-sm text-tenue">
                  {p.clasesPorSemana ? `${plural(p.clasesPorSemana, "clase", "clases")} por semana` : "Clases libres"}
                </div>
              </button>
            );
          })}
        </div>
      )}
      {editando && <FormPlan plan={editando === "nuevo" ? null : editando} onCerrar={() => setEditando(null)} />}
    </div>
  );
}

function FormPlan({ plan, onCerrar }: { plan: Doc<"planes"> | null; onCerrar: () => void }) {
  const guardar = useMutation(api.planes.guardar);
  const eliminar = useMutation(api.planes.eliminar);
  const { ejecutar, cargando } = useAccion();
  const confirmar = useConfirmar();
  const [nombre, setNombre] = useState(plan?.nombre ?? "");
  const [precio, setPrecio] = useState(String(plan?.precio ?? ""));
  const [clases, setClases] = useState(plan?.clasesPorSemana ? String(plan.clasesPorSemana) : "");
  const [activo, setActivo] = useState(plan?.activo ?? true);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const ok = await ejecutar(
      () =>
        guardar({
          id: plan?._id,
          nombre: nombre.trim(),
          precio: Number(precio) || 0,
          clasesPorSemana: clases ? Number(clases) : undefined,
          activo,
        }),
      "Plan guardado",
    );
    if (ok) onCerrar();
  }

  return (
    <Modal titulo={plan ? "Editar plan" : "Nuevo plan"} onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-4">
        <Campo label="Nombre">
          <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="2 veces por semana" required />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo label="Precio mensual ($)">
            <input className="input tabular-nums" type="number" min={0} value={precio} onChange={(e) => setPrecio(e.target.value)} required />
          </Campo>
          <Campo label="Clases por semana" ayuda="Vacío = libre">
            <input className="input" type="number" min={1} value={clases} onChange={(e) => setClases(e.target.value)} />
          </Campo>
        </div>
        <Interruptor activo={activo} onCambiar={setActivo}>
          Activo
        </Interruptor>
        <div className="flex justify-between border-t border-borde pt-4">
          {plan ? (
            <Boton
              type="button"
              variante="fantasma"
              icono={Trash2}
              className="!text-red-600 dark:!text-red-400"
              onClick={async () => {
                if (await confirmar({ titulo: "¿Eliminar plan?", confirmar: "Eliminar", peligro: true })) {
                  if (await ejecutar(() => eliminar({ id: plan._id }), "Plan eliminado")) onCerrar();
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
