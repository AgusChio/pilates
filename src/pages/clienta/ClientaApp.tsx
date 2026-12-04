import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Ban,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  CircleHelp,
  Receipt,
  UserRound,
  X,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { DIAS_CORTOS, diaSemana, formatoFecha, formatoFechaCorta, hoy } from "../../../convex/lib/fechas";
import { estadoMensualidad } from "../../../convex/lib/mensualidad";
import { pesos, plural } from "../../../convex/lib/util";
import AppShell, { Titulo, type ItemMenu } from "../../components/AppShell";
import MiCuenta from "../../components/MiCuenta";
import { Boton, Cargando, Etiqueta, METODOS, Tarjeta, TituloTarjeta, useAccion, useConfirmar, Vacio } from "../../ui";
import type { ClaseDelDia, Yo } from "../../tipos";
import Ayuda from "../Ayuda";

type Seccion = "reservar" | "clases" | "pagos" | "cuenta" | "ayuda";
const MENU: ItemMenu<Seccion>[] = [
  { id: "reservar", texto: "Reservar", icono: CalendarPlus },
  { id: "clases", texto: "Clases", icono: CalendarCheck },
  { id: "pagos", texto: "Pagos", icono: Receipt },
  { id: "cuenta", texto: "Cuenta", icono: UserRound },
  { id: "ayuda", texto: "Ayuda", icono: CircleHelp },
];

export default function ClientaApp({ yo }: { yo: Yo }) {
  const [seccion, setSeccion] = useState<Seccion>("reservar");
  const config = useQuery(api.config.obtener);
  const clienta = yo.clienta!;

  if (!clienta.activa) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Tarjeta className="max-w-md text-center">Tu cuenta está desactivada. Comunicate con el estudio para reactivarla.</Tarjeta>
      </div>
    );
  }

  return (
    <AppShell menu={MENU} actual={seccion} onCambiar={setSeccion} nombre={yo.nombre ?? ""} rol={yo.plan?.nombre ?? "Clienta"}>
      {seccion === "reservar" && config && (
        <div className="space-y-6">
          <Titulo subtitulo="Elegí el día y reservá tu cama">Hola, {yo.nombre?.split(" ")[0]}</Titulo>
          <EstadoCuota yo={yo} diasAviso={config.diasAvisoVencimiento} />
          <Reservar diasAnticipacion={config.diasAnticipacion} />
        </div>
      )}
      {seccion === "clases" && <MisClases horasMinCancelacion={config?.horasMinCancelacion ?? 0} />}
      {seccion === "pagos" && <MisPagos />}
      {seccion === "cuenta" && (
        <div>
          <Titulo>Mi cuenta</Titulo>
          <MiCuenta yo={yo} telefonoInicial={clienta.telefono} />
        </div>
      )}
      {seccion === "ayuda" && <Ayuda rol="clienta" />}
    </AppShell>
  );
}

function EstadoCuota({ yo, diasAviso }: { yo: Yo; diasAviso: number }) {
  const { estado, diasRestantes } = estadoMensualidad(yo.clienta!.vencimiento, hoy(), diasAviso);
  const vence = yo.clienta!.vencimiento;
  const config = {
    al_dia: { icono: CheckCircle2, fondo: "from-emerald-600 to-teal-700", titulo: "Tu mensualidad está al día" },
    por_vencer: {
      icono: Clock,
      fondo: "from-amber-500 to-orange-600",
      titulo: diasRestantes === 0 ? "Tu mensualidad vence hoy" : `Tu mensualidad vence en ${plural(diasRestantes!, "día", "días")}`,
    },
    vencida: { icono: AlertCircle, fondo: "from-rose-600 to-red-700", titulo: "Tu mensualidad está vencida" },
    sin_pago: { icono: CreditCard, fondo: "from-stone-600 to-stone-800", titulo: "Todavía no tenés una mensualidad registrada" },
  }[estado];
  const Icono = config.icono;
  return (
    <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${config.fondo} p-6 text-white`}>
      <div className="absolute -right-10 -top-10 size-40 rounded-full bg-white/10" />
      <div className="relative flex items-start gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
          <Icono className="size-5" />
        </div>
        <div>
          <p className="titulo-display text-xl font-semibold">{config.titulo}</p>
          <p className="mt-1 text-sm text-white/85">
            {vence ? `Cubre hasta el ${formatoFecha(vence).toLowerCase()}` : "Acercate al estudio para abonar tu plan."}
          </p>
          {yo.plan && (
            <span className="mt-3 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              Plan {yo.plan.nombre}
              {yo.plan.clasesPorSemana ? ` · ${yo.plan.clasesPorSemana} clases por semana` : " · libre"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function Reservar({ diasAnticipacion }: { diasAnticipacion: number }) {
  const fechaHoy = hoy();
  const dias = useQuery(api.agenda.dias, { desde: fechaHoy, cantidad: diasAnticipacion + 1 });
  const [seleccion, setSeleccion] = useState(fechaHoy);

  if (!dias) return <Cargando />;
  const dia = dias.find((d) => d.fecha === seleccion) ?? dias[0];

  return (
    <div className="space-y-4">
      <div className="flex min-w-0 gap-2 overflow-x-auto pb-1">
        {dias.map((d) => {
          const disponibles = d.clases
            .filter((c) => !c.pasada && !c.suspendida)
            .reduce((s, c) => s + c.libres, 0);
          const reservadas = d.clases.some((c) => c.miReserva);
          const activa = d.fecha === dia?.fecha;
          return (
            <button
              key={d.fecha}
              onClick={() => setSeleccion(d.fecha)}
              className={`relative flex min-w-[64px] flex-col items-center rounded-2xl border px-3 py-2.5 transition ${
                activa
                  ? "border-transparent bg-marca-600 text-white shadow-lg shadow-marca-900/20 dark:bg-marca-500"
                  : "border-borde bg-superficie hover:border-marca-400/50"
              }`}
            >
              <span className={`text-[11px] font-semibold uppercase ${activa ? "text-white/80" : "text-suave"}`}>
                {DIAS_CORTOS[diaSemana(d.fecha)]}
              </span>
              <span className="titulo-display text-xl font-semibold">{Number(d.fecha.slice(8))}</span>
              <span className={`text-[10px] ${activa ? "text-white/80" : "text-suave"}`}>
                {d.clases.length === 0 ? "—" : disponibles === 0 ? "Completo" : plural(disponibles, "libre", "libres")}
              </span>
              {reservadas && <span className={`absolute right-2 top-2 size-1.5 rounded-full ${activa ? "bg-white" : "bg-marca-500"}`} />}
            </button>
          );
        })}
      </div>
      {dia && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{formatoFecha(dia.fecha)}</h2>
            {dia.bloqueo && (
              <Etiqueta className="!bg-amber-500/10 !text-amber-700 dark:!text-amber-400">
                <AlertCircle className="size-3.5" />
                {dia.bloqueo}
              </Etiqueta>
            )}
          </div>
          {dia.clases.length === 0 ? (
            <Vacio icono={CalendarPlus}>No hay clases este día</Vacio>
          ) : (
            dia.clases.map((c) => <ClaseCard key={c.turnoId} clase={c} bloqueo={dia.bloqueo} />)
          )}
        </div>
      )}
    </div>
  );
}

function ClaseCard({ clase, bloqueo }: { clase: ClaseDelDia; bloqueo: string | null }) {
  const reservar = useMutation(api.agenda.reservar);
  const cancelar = useMutation(api.agenda.cancelar);
  const { ejecutar, cargando } = useAccion();
  const confirmar = useConfirmar();
  const reservada = clase.miReserva !== null;
  const inactiva = clase.pasada || clase.suspendida;

  return (
    <div
      className={`flex min-w-0 items-center gap-3 rounded-3xl border bg-superficie p-3 transition sm:gap-4 sm:p-4 ${
        reservada ? "border-marca-400/70 ring-4 ring-marca-500/10" : "border-borde"
      } ${inactiva ? "opacity-55" : ""}`}
    >
      <div className="w-14 shrink-0 text-center">
        <div className="titulo-display text-xl font-semibold tabular-nums">{clase.horaInicio}</div>
        <div className="text-xs tabular-nums text-suave">{clase.horaFin}</div>
      </div>
      <div className="h-12 w-1 shrink-0 rounded-full" style={{ background: clase.profesor?.color ?? "#999" }} />
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{clase.nombre}</div>
        <div className="text-sm text-tenue">
          {clase.profesor ? `con ${clase.profesor.nombre}` : ""} · {clase.duracionMin} min
        </div>
        <div className="mt-1 text-xs font-semibold">
          {clase.suspendida ? (
            <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
              <Ban className="size-3" />
              Suspendida{clase.motivoSuspension ? `: ${clase.motivoSuspension}` : ""}
            </span>
          ) : reservada ? (
            <span className="flex items-center gap-1 text-acento">
              <CheckCircle2 className="size-3" />
              Tenés tu lugar
            </span>
          ) : (
            <span className={clase.libres === 0 ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}>
              {clase.libres === 0 ? "Completa" : clase.libres === 1 ? "1 cama libre" : `${clase.libres} camas libres`}
            </span>
          )}
        </div>
      </div>
      {!inactiva &&
        (reservada ? (
          <Boton
            variante="secundario"
            icono={X}
            aria-label="Cancelar reserva"
            cargando={cargando}
            onClick={async () => {
              if (await confirmar({ titulo: "¿Cancelar la reserva?", mensaje: `${clase.nombre} a las ${clase.horaInicio}. Tu cama queda libre para otra persona.`, confirmar: "Cancelar reserva", peligro: true })) {
                void ejecutar(() => cancelar({ reservaId: clase.miReserva!._id }), "Reserva cancelada");
              }
            }}
          >
            <span className="hidden sm:inline">Cancelar</span>
          </Boton>
        ) : (
          <Boton
            icono={CalendarPlus}
            aria-label="Reservar"
            className="shrink-0 px-3"
            cargando={cargando}
            disabled={clase.libres === 0 || bloqueo !== null}
            title={bloqueo ?? undefined}
            onClick={() => ejecutar(() => reservar({ turnoId: clase.turnoId, fecha: clase.fecha }), "Clase reservada")}
          >
            <span className="hidden sm:inline">Reservar</span>
          </Boton>
        ))}
    </div>
  );
}

function MisClases({ horasMinCancelacion }: { horasMinCancelacion: number }) {
  const reservas = useQuery(api.agenda.misReservas);
  const cancelar = useMutation(api.agenda.cancelar);
  const { ejecutar, cargando } = useAccion();
  const confirmar = useConfirmar();
  if (!reservas) return <Cargando />;
  const proximas = reservas.filter((r) => r.futura);
  const pasadas = reservas.filter((r) => !r.futura).reverse();

  return (
    <div className="space-y-5">
      <Titulo subtitulo={horasMinCancelacion > 0 ? `Podés cancelar hasta ${horasMinCancelacion} hs antes del inicio de la clase.` : undefined}>
        Mis clases
      </Titulo>
      <Tarjeta>
        <TituloTarjeta icono={CalendarCheck}>Próximas</TituloTarjeta>
        {proximas.length === 0 ? (
          <Vacio icono={CalendarPlus}>No tenés clases reservadas</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {proximas.map((r) => (
              <li key={r._id} className="flex items-center gap-4 py-3">
                <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-marca-500/10 text-acento">
                  <span className="text-[10px] font-bold uppercase">{DIAS_CORTOS[diaSemana(r.fecha)]}</span>
                  <span className="titulo-display text-lg font-semibold leading-none">{Number(r.fecha.slice(8))}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{r.nombre}</div>
                  <div className="text-sm text-tenue">
                    {r.horaInicio} a {r.horaFin}
                    {r.profesor && ` · ${r.profesor}`}
                  </div>
                </div>
                <Boton
                  chico
                  variante="secundario"
                  icono={X}
                  disabled={cargando}
                  onClick={async () => {
                    if (await confirmar({ titulo: "¿Cancelar la reserva?", mensaje: `${r.nombre}, ${formatoFecha(r.fecha).toLowerCase()} a las ${r.horaInicio}.`, confirmar: "Cancelar reserva", peligro: true })) {
                      void ejecutar(() => cancelar({ reservaId: r._id }), "Reserva cancelada");
                    }
                  }}
                >
                  Cancelar
                </Boton>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
      {pasadas.length > 0 && (
        <Tarjeta>
          <TituloTarjeta icono={History}>Últimas clases</TituloTarjeta>
          <ul className="divide-y divide-borde text-sm">
            {pasadas.map((r) => (
              <li key={r._id} className="flex items-center justify-between py-2.5">
                <span className="text-tenue">
                  <span className="font-medium text-texto">{formatoFechaCorta(r.fecha)}</span> · {r.horaInicio} · {r.nombre}
                </span>
                <span
                  className={`text-xs font-semibold ${r.estado === "ausente" ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}
                >
                  {r.estado === "ausente" ? "Ausente" : r.estado === "presente" ? "Presente" : "Reservada"}
                </span>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}
    </div>
  );
}

function MisPagos() {
  const pagos = useQuery(api.pagos.misPagos);
  if (!pagos) return <Cargando />;
  return (
    <div>
      <Titulo>Mis pagos</Titulo>
      <Tarjeta>
        {pagos.length === 0 ? (
          <Vacio icono={Receipt}>Todavía no hay pagos registrados</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {pagos.map((p) => (
              <li key={p._id} className="flex items-center gap-4 py-3.5">
                <div className="flex size-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Receipt className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{p.planNombre}</div>
                  <div className="text-sm text-tenue">
                    Del {formatoFechaCorta(p.desde)} al {formatoFechaCorta(p.hasta)} · {METODOS[p.metodo]}
                  </div>
                </div>
                <span className="font-bold tabular-nums">{pesos(p.monto)}</span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}
