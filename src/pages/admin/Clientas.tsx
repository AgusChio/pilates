import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { ChevronRight, Search, UserPlus, Users } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { EstadoMensualidad } from "../../../convex/lib/mensualidad";
import { formatoFechaCorta } from "../../../convex/lib/fechas";
import { Titulo } from "../../components/AppShell";
import { LinkWhatsApp } from "../../components/WhatsApp";
import { Avatar, Boton, Cargando, EstadoBadge, Vacio } from "../../ui";
import FichaClienta, { FormClienta } from "./FichaClienta";

type Filtro = "todas" | EstadoMensualidad | "inactivas";

const FILTROS: [Filtro, string][] = [
  ["todas", "Todas"],
  ["al_dia", "Al día"],
  ["por_vencer", "Por vencer"],
  ["vencida", "Vencidas"],
  ["sin_pago", "Sin pagos"],
  ["inactivas", "Inactivas"],
];

export default function Clientas() {
  const clientas = useQuery(api.clientas.listar);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [abierta, setAbierta] = useState<Id<"clientas"> | null>(null);
  const [creando, setCreando] = useState(false);

  const filtradas = useMemo(() => {
    const t = busqueda.toLowerCase().trim();
    return (clientas ?? []).filter((c) => {
      if (filtro === "inactivas" ? c.activa : !c.activa) return false;
      if (filtro !== "todas" && filtro !== "inactivas" && c.estado !== filtro) return false;
      return !t || c.nombre.toLowerCase().includes(t) || c.dni.includes(t) || c.telefono.includes(t);
    });
  }, [clientas, busqueda, filtro]);

  const conteo = (f: Filtro) =>
    (clientas ?? []).filter((c) => (f === "inactivas" ? !c.activa : c.activa && (f === "todas" || c.estado === f))).length;

  return (
    <div>
      <Titulo
        subtitulo={clientas ? `${conteo("todas")} clientas activas` : undefined}
        accion={
          <Boton icono={UserPlus} onClick={() => setCreando(true)}>
            Nueva clienta
          </Boton>
        }
      >
        Clientas
      </Titulo>
      <div className="mb-5 space-y-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-suave" />
          <input className="input pl-10" placeholder="Buscar por nombre, DNI o teléfono" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>
        <div className="flex min-w-0 gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
          {FILTROS.map(([f, texto]) => (
            <button
              key={f}
              onClick={() => setFiltro(f)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filtro === f ? "bg-texto text-fondo" : "border border-borde bg-superficie text-tenue hover:text-texto"
              }`}
            >
              {texto} <span className="opacity-60">{conteo(f)}</span>
            </button>
          ))}
        </div>
      </div>

      {!clientas ? (
        <Cargando />
      ) : filtradas.length === 0 ? (
        <Vacio icono={Users}>No hay clientas para mostrar</Vacio>
      ) : (
        <ul className="grid gap-2">
          {filtradas.map((c) => (
            <li key={c._id} className="flex items-center gap-2 rounded-2xl border border-borde bg-superficie p-3">
              <button
                type="button"
                onClick={() => setAbierta(c._id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <Avatar nombre={c.nombre} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{c.nombre}</div>
                  <div className="mt-0.5 truncate text-xs text-tenue">
                    DNI {c.dni} · {c.telefono}
                    {c.plan ? ` · ${c.plan.nombre}` : ""}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <EstadoBadge estado={c.estado} />
                    {c.vencimiento && <span className="text-[11px] text-suave">vence {formatoFechaCorta(c.vencimiento)}</span>}
                    {!c.userId && <span className="text-[11px] text-suave">sin cuenta</span>}
                  </div>
                </div>
                <ChevronRight className="size-4 shrink-0 text-suave" />
              </button>
              <div className="hidden shrink-0 sm:block">
                <LinkWhatsApp chico telefono={c.telefono} mensaje={`Hola ${c.nombre.split(" ")[0]}!`} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {abierta && <FichaClienta id={abierta} onCerrar={() => setAbierta(null)} />}
      {creando && (
        <FormClienta
          onCerrar={(id) => {
            setCreando(false);
            if (id) setAbierta(id);
          }}
        />
      )}
    </div>
  );
}
