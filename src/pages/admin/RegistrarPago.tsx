import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { ArrowRight, Check } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Doc, Id } from "../../../convex/_generated/dataModel";
import { formatoFechaCorta, hoy, sumarDias, sumarMeses } from "../../../convex/lib/fechas";
import SelectorClienta from "../../components/SelectorClienta";
import { Avatar, Boton, Campo, METODOS, Modal, useAccion } from "../../ui";

type Metodo = Doc<"pagos">["metodo"];
type ClientaOpcion = { _id: Id<"clientas">; nombre: string; vencimiento?: string; planId?: Id<"planes"> };

export default function RegistrarPago({
  clientaId: clientaInicial,
  onCerrar,
}: {
  clientaId?: Id<"clientas">;
  onCerrar: () => void;
}) {
  const [clientaId, setClientaId] = useState<Id<"clientas"> | undefined>(clientaInicial);
  const opciones = useQuery(api.clientas.opciones);
  const planes = useQuery(api.planes.listar);
  const clienta = opciones?.find((c) => c._id === clientaId);
  return (
    <Modal titulo="Registrar pago" subtitulo="Mensualidad de una clienta" onCerrar={onCerrar}>
      {!opciones || !planes ? null : !clienta ? (
        <Campo label="Clienta">
          <SelectorClienta onElegir={setClientaId} />
        </Campo>
      ) : (
        <FormPago
          key={clienta._id}
          clienta={clienta}
          planes={planes}
          onCerrar={onCerrar}
          onCambiar={clientaInicial ? undefined : () => setClientaId(undefined)}
        />
      )}
    </Modal>
  );
}

function FormPago({
  clienta,
  planes,
  onCerrar,
  onCambiar,
}: {
  clienta: ClientaOpcion;
  planes: Doc<"planes">[];
  onCerrar: () => void;
  onCambiar?: () => void;
}) {
  const registrar = useMutation(api.pagos.registrar);
  const { ejecutar, cargando } = useAccion();
  const fechaHoy = hoy();
  // Si todavía está al día, el nuevo período arranca al día siguiente del vencimiento.
  const desdeSugerido =
    clienta.vencimiento && clienta.vencimiento >= fechaHoy ? sumarDias(clienta.vencimiento, 1) : fechaHoy;
  const planInicial = planes.find((p) => p._id === clienta.planId && p.activo);

  const [planId, setPlanId] = useState<string>(planInicial?._id ?? "");
  const [monto, setMonto] = useState(planInicial ? String(planInicial.precio) : "");
  const [fechaPago, setFechaPago] = useState(fechaHoy);
  const [desde, setDesde] = useState(desdeSugerido);
  const [meses, setMeses] = useState(1);
  const [hasta, setHasta] = useState(sumarDias(sumarMeses(desdeSugerido, 1), -1));
  const [metodo, setMetodo] = useState<Metodo>("efectivo");
  const [nota, setNota] = useState("");

  const recalcular = (d: string, m: number) => setHasta(sumarDias(sumarMeses(d, m), -1));
  const precioPlan = (id: string, m: number) => {
    const plan = planes.find((p) => p._id === id);
    if (plan) setMonto(String(plan.precio * m));
  };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const ok = await ejecutar(
      () =>
        registrar({
          clientaId: clienta._id,
          planId: planId ? (planId as Id<"planes">) : undefined,
          monto: Number(monto) || 0,
          fechaPago,
          desde,
          hasta,
          metodo,
          nota: nota.trim() || undefined,
        }),
      `Pago registrado. ${clienta.nombre} queda cubierta hasta el ${formatoFechaCorta(hasta)}`,
    );
    if (ok) onCerrar();
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      <div className="flex items-center gap-3 rounded-2xl bg-superficie-2 p-3">
        <Avatar nombre={clienta.nombre} />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{clienta.nombre}</div>
          <div className="text-xs text-tenue">
            {clienta.vencimiento ? `Vence actualmente el ${formatoFechaCorta(clienta.vencimiento)}` : "Sin pagos previos"}
          </div>
        </div>
        {onCambiar && (
          <Boton type="button" chico variante="fantasma" onClick={onCambiar}>
            Cambiar
          </Boton>
        )}
      </div>

      <div>
        <span className="label">Plan</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {[...planes.filter((p) => p.activo), null].map((p) => {
            const id = p?._id ?? "";
            const activo = planId === id;
            return (
              <button
                type="button"
                key={id || "personalizado"}
                onClick={() => {
                  setPlanId(id);
                  precioPlan(id, meses);
                }}
                className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left text-sm transition ${
                  activo ? "border-marca-500 bg-marca-500/10" : "border-borde hover:border-marca-400/50"
                }`}
              >
                <span>
                  <span className="block font-semibold">{p?.nombre ?? "Personalizado"}</span>
                  {p && <span className="text-xs tabular-nums text-tenue">${p.precio.toLocaleString("es-AR")} / mes</span>}
                </span>
                {activo && <Check className="size-4 text-acento" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Campo label="Meses">
          <select
            className="input"
            value={meses}
            onChange={(e) => {
              const m = Number(e.target.value);
              setMeses(m);
              recalcular(desde, m);
              precioPlan(planId, m);
            }}
          >
            {[1, 2, 3, 6, 12].map((m) => (
              <option key={m} value={m}>
                {m} {m === 1 ? "mes" : "meses"}
              </option>
            ))}
          </select>
        </Campo>
        <Campo label="Monto ($)">
          <input className="input tabular-nums" type="number" min={0} value={monto} onChange={(e) => setMonto(e.target.value)} required />
        </Campo>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
        <Campo label="Cubre desde">
          <input
            className="input"
            type="date"
            value={desde}
            onChange={(e) => {
              setDesde(e.target.value);
              recalcular(e.target.value, meses);
            }}
            required
          />
        </Campo>
        <ArrowRight className="mb-3 size-4 text-suave" />
        <Campo label="Hasta (inclusive)">
          <input className="input" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} required />
        </Campo>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Campo label="Método">
          <select className="input" value={metodo} onChange={(e) => setMetodo(e.target.value as Metodo)}>
            {Object.entries(METODOS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Campo>
        <Campo label="Fecha de pago">
          <input className="input" type="date" value={fechaPago} onChange={(e) => setFechaPago(e.target.value)} required />
        </Campo>
      </div>
      <Campo label="Nota">
        <input className="input" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Opcional" />
      </Campo>

      <div className="flex justify-end gap-2 pt-1">
        <Boton type="button" variante="fantasma" onClick={onCerrar}>
          Cancelar
        </Boton>
        <Boton type="submit" icono={Check} cargando={cargando}>
          Registrar pago
        </Boton>
      </div>
    </form>
  );
}
