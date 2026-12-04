import { useState } from "react";
import { useQuery } from "convex/react";
import {
  AlarmClock,
  ArrowUpRight,
  CalendarDays,
  CircleAlert,
  Gauge,
  TrendingUp,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { formatoFecha, formatoFechaCorta, nombreMes } from "../../../convex/lib/fechas";
import { pesos, plural } from "../../../convex/lib/util";
import { Titulo } from "../../components/AppShell";
import DetalleClase from "../../components/DetalleClase";
import { LinkWhatsApp } from "../../components/WhatsApp";
import { Avatar, Cargando, Ocupacion, Tarjeta, TituloTarjeta, Vacio } from "../../ui";
import type { Seccion } from "./AdminApp";
import FichaClienta from "./FichaClienta";

export default function Panel({ irA }: { irA: (s: Seccion) => void }) {
  const r = useQuery(api.panel.resumen);
  const ingresos = useQuery(api.pagos.ingresosMensuales);
  const config = useQuery(api.config.obtener);
  const [clientaId, setClientaId] = useState<Id<"clientas"> | null>(null);
  const [clase, setClase] = useState<{ turnoId: Id<"turnos">; fecha: string } | null>(null);

  if (!r || !config) return <Cargando />;
  const maxIngreso = Math.max(1, ...(ingresos ?? []).map((i) => i.total));

  return (
    <div className="space-y-6">
      <Titulo subtitulo={formatoFecha(r.fechaHoy)}>Resumen</Titulo>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icono={Users} titulo="Clientas activas" valor={r.totalActivas} detalle={`${r.alDia} al día`} onClick={() => irA("clientas")} />
        <Kpi icono={CircleAlert} titulo="Cuotas vencidas" valor={r.vencidas} detalle={`${plural(r.sinPago, "clienta", "clientas")} sin pagos`} alerta={r.vencidas > 0} onClick={() => irA("clientas")} />
        <Kpi icono={Wallet} titulo="Ingresos del mes" valor={pesos(r.ingresosMes)} detalle={plural(r.pagosMes, "pago", "pagos")} onClick={() => irA("pagos")} />
        <Kpi icono={Gauge} titulo="Ocupación hoy" valor={`${r.ocupacionHoy}%`} detalle={plural(r.clasesHoy.length, "clase", "clases")} onClick={() => irA("agenda")} />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Tarjeta className="lg:col-span-3">
          <TituloTarjeta icono={CalendarDays}>Clases de hoy</TituloTarjeta>
          <ListaClases clases={r.clasesHoy} onAbrir={setClase} />
          {r.clasesManana.length > 0 && (
            <>
              <h4 className="mb-2 mt-6 text-xs font-bold uppercase tracking-wider text-suave">Mañana</h4>
              <ListaClases clases={r.clasesManana} onAbrir={setClase} />
            </>
          )}
        </Tarjeta>

        <Tarjeta className="lg:col-span-2">
          <TituloTarjeta icono={AlarmClock}>Por vencer</TituloTarjeta>
          <p className="-mt-2 mb-3 text-xs text-suave">Próximos {config.diasAvisoVencimiento} días</p>
          <ListaAviso
            clientas={r.porVencer}
            onAbrir={setClientaId}
            mensaje={(c) =>
              `Hola ${c.nombre.split(" ")[0]}! Te recordamos que tu mensualidad de ${config.nombreEstudio} vence el ${formatoFechaCorta(c.vencimiento!)}. ¡Te esperamos!`
            }
            vacio="Ninguna vence en los próximos días"
          />
          <h4 className="mb-3 mt-6 flex items-center gap-2 font-semibold">
            <CircleAlert className="size-4 text-red-500" />
            Vencidas en el último mes
          </h4>
          <ListaAviso
            clientas={r.vencidasRecientes}
            onAbrir={setClientaId}
            mensaje={(c) =>
              `Hola ${c.nombre.split(" ")[0]}! Tu mensualidad de ${config.nombreEstudio} venció el ${formatoFechaCorta(c.vencimiento!)}. Cuando quieras la renovamos para que sigas reservando tus clases.`
            }
            vacio="No hay cuotas vencidas recientemente"
          />
        </Tarjeta>
      </div>

      {ingresos && (
        <Tarjeta>
          <TituloTarjeta icono={TrendingUp}>Ingresos de los últimos 6 meses</TituloTarjeta>
          <div className="flex h-52 items-end gap-2 sm:gap-4">
            {ingresos.map((i, idx) => {
              const ultimo = idx === ingresos.length - 1;
              return (
                <div key={i.mes} className="group flex flex-1 flex-col items-center gap-2">
                  <span className="text-[11px] font-semibold tabular-nums text-tenue opacity-0 transition group-hover:opacity-100 sm:opacity-100">
                    {i.total ? pesos(i.total) : ""}
                  </span>
                  <div
                    className={`w-full max-w-16 rounded-xl transition-all ${ultimo ? "bg-gradient-to-t from-marca-600 to-marca-400" : "bg-marca-500/20 group-hover:bg-marca-500/35"}`}
                    style={{ height: `${Math.max(4, (i.total / maxIngreso) * 140)}px` }}
                  />
                  <span className={`text-xs font-semibold capitalize ${ultimo ? "text-acento" : "text-suave"}`}>
                    {nombreMes(i.mes).slice(0, 3)}
                  </span>
                </div>
              );
            })}
          </div>
        </Tarjeta>
      )}

      {clientaId && <FichaClienta id={clientaId} onCerrar={() => setClientaId(null)} />}
      {clase && <DetalleClase {...clase} esAdmin onCerrar={() => setClase(null)} />}
    </div>
  );
}

function Kpi(props: {
  icono: LucideIcon;
  titulo: string;
  valor: string | number;
  detalle: string;
  alerta?: boolean;
  onClick: () => void;
}) {
  const Icono = props.icono;
  return (
    <button
      onClick={props.onClick}
      className="group rounded-3xl border border-borde bg-superficie p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/5"
    >
      <div className="flex items-center justify-between">
        <div className={`flex size-9 items-center justify-center rounded-xl ${props.alerta ? "bg-red-500/10 text-red-500" : "bg-marca-500/10 text-acento"}`}>
          <Icono className="size-4" />
        </div>
        <ArrowUpRight className="size-4 text-suave opacity-0 transition group-hover:opacity-100" />
      </div>
      <div className="titulo-display mt-4 text-2xl font-semibold tabular-nums md:text-3xl">{props.valor}</div>
      <div className="mt-0.5 text-xs font-semibold text-tenue">{props.titulo}</div>
      <div className="text-xs text-suave">{props.detalle}</div>
    </button>
  );
}

type Clase = {
  turnoId: Id<"turnos">;
  fecha: string;
  nombre: string;
  horaInicio: string;
  horaFin: string;
  camas: number;
  ocupadas: number;
  suspendida: boolean;
  pasada: boolean;
  profesor: { nombre: string; color: string } | null;
};

function ListaClases({ clases, onAbrir }: { clases: Clase[]; onAbrir: (c: { turnoId: Id<"turnos">; fecha: string }) => void }) {
  if (clases.length === 0) return <Vacio icono={CalendarDays}>No hay clases</Vacio>;
  return (
    <ul className="space-y-1.5">
      {clases.map((c) => (
        <li key={c.turnoId}>
          <button
            onClick={() => onAbrir({ turnoId: c.turnoId, fecha: c.fecha })}
            className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition hover:bg-superficie-2 ${c.pasada ? "opacity-55" : ""}`}
          >
            <div className="h-9 w-1 rounded-full" style={{ background: c.profesor?.color }} />
            <div className="shrink-0 text-sm font-bold tabular-nums sm:w-28">
              {c.horaInicio} <span className="hidden font-normal text-suave sm:inline">– {c.horaFin}</span>
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <div className="truncate font-semibold">{c.nombre}</div>
              <div className="truncate text-xs text-tenue">{c.profesor?.nombre}</div>
            </div>
            {c.suspendida ? (
              <span className="text-xs font-semibold text-red-600 dark:text-red-400">Suspendida</span>
            ) : (
              <Ocupacion ocupadas={c.ocupadas} camas={c.camas} />
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

type Aviso = { _id: Id<"clientas">; nombre: string; telefono: string; vencimiento?: string; diasRestantes: number | null };

function ListaAviso({
  clientas,
  onAbrir,
  mensaje,
  vacio,
}: {
  clientas: Aviso[];
  onAbrir: (id: Id<"clientas">) => void;
  mensaje: (c: Aviso) => string;
  vacio: string;
}) {
  if (clientas.length === 0) return <p className="rounded-2xl bg-superficie-2 px-4 py-3 text-sm text-tenue">{vacio}</p>;
  return (
    <ul className="space-y-1">
      {clientas.map((c) => (
        <li key={c._id} className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-superficie-2">
          <button onClick={() => onAbrir(c._id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
            <Avatar nombre={c.nombre} tamano="size-8" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{c.nombre}</div>
              <div className="text-xs text-tenue">
                {c.diasRestantes! >= 0
                  ? c.diasRestantes === 0
                    ? "Vence hoy"
                    : `Vence en ${plural(c.diasRestantes!, "día", "días")}`
                  : `Venció hace ${plural(-c.diasRestantes!, "día", "días")}`}
              </div>
            </div>
          </button>
          <LinkWhatsApp chico telefono={c.telefono} mensaje={mensaje(c)} mostrarNumero={false} />
        </li>
      ))}
    </ul>
  );
}
