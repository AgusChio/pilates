import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { CalendarDays, CircleHelp, Clock, Home, NotebookPen, Search, UserRound, Users } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { formatoFecha, formatoFechaCorta, hoy } from "../../../convex/lib/fechas";
import { plural } from "../../../convex/lib/util";
import AppShell, { Titulo, type ItemMenu } from "../../components/AppShell";
import AgendaSemanal from "../../components/AgendaSemanal";
import DetalleClase from "../../components/DetalleClase";
import MiCuenta from "../../components/MiCuenta";
import { LinkWhatsApp } from "../../components/WhatsApp";
import { Avatar, Cargando, EstadoBadge, Ocupacion, Tarjeta, Vacio } from "../../ui";
import type { Yo } from "../../tipos";
import Ayuda from "../Ayuda";

type Seccion = "inicio" | "agenda" | "alumnas" | "cuenta" | "ayuda";
const MENU: ItemMenu<Seccion>[] = [
  { id: "inicio", texto: "Inicio", icono: Home },
  { id: "agenda", texto: "Agenda", icono: CalendarDays },
  { id: "alumnas", texto: "Alumnas", icono: Users },
  { id: "cuenta", texto: "Cuenta", icono: UserRound },
  { id: "ayuda", texto: "Ayuda", icono: CircleHelp },
];

export default function ProfeApp({ yo }: { yo: Yo }) {
  const [seccion, setSeccion] = useState<Seccion>("inicio");
  const nombre = yo.nombre ?? "Profe";

  if (!yo.profesor?.activo) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Tarjeta className="max-w-md text-center">Tu acceso de profe está desactivado. Hablá con el estudio.</Tarjeta>
      </div>
    );
  }

  return (
    <AppShell menu={MENU} actual={seccion} onCambiar={setSeccion} nombre={nombre} rol="Profe">
      {seccion === "inicio" && <Inicio nombre={nombre} />}
      {seccion === "agenda" && <AgendaSemanal esAdmin={false} />}
      {seccion === "alumnas" && <Alumnas />}
      {seccion === "cuenta" && <MiCuenta yo={yo} telefonoInicial={yo.profesor.telefono ?? ""} />}
      {seccion === "ayuda" && <Ayuda rol="profe" />}
    </AppShell>
  );
}

function Inicio({ nombre }: { nombre: string }) {
  const fechaHoy = hoy();
  const dias = useQuery(api.agenda.dias, { desde: fechaHoy, cantidad: 7 });
  const [clase, setClase] = useState<{ turnoId: Id<"turnos">; fecha: string } | null>(null);
  if (!dias) return <Cargando />;
  const conClases = dias
    .map((d) => ({ ...d, clases: d.clases.filter((c) => !(d.fecha === fechaHoy && c.pasada)) }))
    .filter((d) => d.clases.length > 0);
  const hoyClases = dias[0]?.clases ?? [];
  const alumnasHoy = hoyClases.filter((c) => !c.suspendida).reduce((s, c) => s + c.ocupadas, 0);

  return (
    <div className="space-y-6">
      <Titulo subtitulo={formatoFecha(fechaHoy)}>Hola, {nombre.split(" ")[0]}</Titulo>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Tarjeta>
          <div className="text-xs font-semibold text-tenue">Clases hoy</div>
          <div className="titulo-display mt-1 text-3xl font-semibold">{hoyClases.length}</div>
        </Tarjeta>
        <Tarjeta>
          <div className="text-xs font-semibold text-tenue">Alumnas hoy</div>
          <div className="titulo-display mt-1 text-3xl font-semibold">{alumnasHoy}</div>
        </Tarjeta>
      </div>
      <div className="space-y-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-suave">Próximas clases</h2>
        {conClases.length === 0 && <Vacio icono={CalendarDays}>No tenés clases en los próximos 7 días</Vacio>}
        {conClases.map((d) => (
          <div key={d.fecha}>
            <h3 className="mb-2 font-semibold">{d.fecha === fechaHoy ? "Hoy" : formatoFecha(d.fecha)}</h3>
            <div className="grid gap-2 md:grid-cols-2">
              {d.clases.map((c) => (
                <button
                  key={c.turnoId}
                  onClick={() => setClase({ turnoId: c.turnoId, fecha: c.fecha })}
                  className={`flex items-center gap-4 rounded-2xl border border-borde bg-superficie p-4 text-left transition hover:border-marca-400/50 hover:shadow-md ${c.suspendida ? "opacity-55" : ""}`}
                >
                  <div className="flex size-12 flex-col items-center justify-center rounded-xl bg-marca-500/10 text-acento">
                    <Clock className="size-4" />
                    <span className="text-xs font-bold tabular-nums">{c.horaInicio}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{c.nombre}</div>
                    <div className="text-xs text-tenue">
                      {c.suspendida ? "Suspendida" : `${c.horaInicio} a ${c.horaFin} · ${c.duracionMin} min`}
                    </div>
                  </div>
                  <Ocupacion ocupadas={c.ocupadas} camas={c.camas} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {clase && <DetalleClase {...clase} esAdmin={false} onCerrar={() => setClase(null)} />}
    </div>
  );
}

function Alumnas() {
  const alumnas = useQuery(api.profesores.misAlumnas);
  const [busqueda, setBusqueda] = useState("");
  const filtradas = useMemo(() => {
    const t = busqueda.toLowerCase().trim();
    return (alumnas ?? []).filter((a) => !t || a.nombre.toLowerCase().includes(t) || a.telefono.includes(t));
  }, [alumnas, busqueda]);

  return (
    <div>
      <Titulo subtitulo="Alumnas que vinieron o reservaron en tus clases (últimos 60 días y próximos 30)">Mis alumnas</Titulo>
      <div className="relative mb-5 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-suave" />
        <input className="input pl-10" placeholder="Buscar por nombre o teléfono" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </div>
      {!alumnas ? (
        <Cargando />
      ) : filtradas.length === 0 ? (
        <Vacio icono={Users}>Todavía no hay alumnas en tus clases</Vacio>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtradas.map((a) => (
            <Tarjeta key={a._id} className="!p-4">
              <div className="flex items-start gap-3">
                <Avatar nombre={a.nombre} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{a.nombre}</span>
                    <EstadoBadge estado={a.estado} />
                  </div>
                  <div className="mt-1 text-xs text-tenue">
                    {plural(a.clases, "clase", "clases")} · {plural(a.presentes, "presente", "presentes")}
                    {a.ultima && ` · última ${formatoFechaCorta(a.ultima)}`}
                    {a.proxima && ` · próxima ${formatoFechaCorta(a.proxima)}`}
                  </div>
                  {a.notas && (
                    <div className="mt-2 flex items-start gap-1.5 rounded-xl bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-800 dark:text-amber-300">
                      <NotebookPen className="mt-0.5 size-3 shrink-0" />
                      {a.notas}
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-3 flex justify-end">
                <LinkWhatsApp chico telefono={a.telefono} mensaje={`Hola ${a.nombre.split(" ")[0]}!`} />
              </div>
            </Tarjeta>
          ))}
        </div>
      )}
    </div>
  );
}
