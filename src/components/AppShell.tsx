import { useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { LogOut, Monitor, Moon, MoreHorizontal, Sun, type LucideIcon } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { useTema, type Tema } from "../tema";
import { Avatar, BotonIcono } from "../ui";
import Logo from "./Logo";

export type ItemMenu<T extends string> = { id: T; texto: string; icono: LucideIcon };

const TEMAS: [Tema, LucideIcon, string][] = [
  ["claro", Sun, "Modo claro"],
  ["oscuro", Moon, "Modo oscuro"],
  ["sistema", Monitor, "Según el dispositivo"],
];

export function SelectorTema() {
  const { tema, setTema } = useTema();
  return (
    <div className="flex rounded-xl bg-superficie-2 p-1">
      {TEMAS.map(([t, Icono, texto]) => (
        <button
          key={t}
          onClick={() => setTema(t)}
          aria-label={texto}
          title={texto}
          className={`flex flex-1 items-center justify-center rounded-lg py-1.5 transition ${
            tema === t ? "bg-superficie text-texto shadow-sm" : "text-suave hover:text-texto"
          }`}
        >
          <Icono className="size-4" />
        </button>
      ))}
    </div>
  );
}

function BotonTemaMovil() {
  const { tema, setTema } = useTema();
  const i = TEMAS.findIndex(([t]) => t === tema);
  const [, Icono] = TEMAS[i];
  const [, , siguiente] = TEMAS[(i + 1) % TEMAS.length];
  return <BotonIcono icono={Icono} etiqueta={`Cambiar a: ${siguiente.toLowerCase()}`} onClick={() => setTema(TEMAS[(i + 1) % TEMAS.length][0])} />;
}

export default function AppShell<T extends string>({
  menu,
  actual,
  onCambiar,
  nombre,
  rol,
  children,
}: {
  menu: ItemMenu<T>[];
  actual: T;
  onCambiar: (id: T) => void;
  nombre: string;
  rol: string;
  children: ReactNode;
}) {
  const config = useQuery(api.config.obtener);
  const { signOut } = useAuthActions();
  const estudio = config?.nombreEstudio ?? "";

  return (
    <div className="flex h-dvh overflow-hidden md:flex-row">
      <aside className="hidden h-dvh w-64 shrink-0 flex-col border-r border-borde bg-superficie px-4 py-5 md:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <Logo />
          <div className="titulo-display min-w-0 truncate text-lg font-semibold leading-tight">{estudio}</div>
        </div>
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto">
          {menu.map(({ id, texto, icono: Icono }) => (
            <button
              key={id}
              onClick={() => onCambiar(id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                actual === id ? "bg-marca-500/10 text-acento" : "text-tenue hover:bg-superficie-2 hover:text-texto"
              }`}
            >
              <Icono className="size-[18px]" strokeWidth={actual === id ? 2.2 : 1.8} />
              {texto}
            </button>
          ))}
        </nav>
        <div className="space-y-3">
          <SelectorTema />
          <div className="flex items-center gap-3 rounded-2xl bg-superficie-2 p-2.5">
            <Avatar nombre={nombre} tamano="size-9" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{nombre}</div>
              <div className="text-xs text-suave">{rol}</div>
            </div>
            <BotonIcono icono={LogOut} etiqueta="Cerrar sesión" onClick={() => void signOut()} />
          </div>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="z-30 flex shrink-0 items-center justify-between border-b border-borde bg-superficie px-4 py-2.5 md:hidden">
        <div className="flex items-center gap-2.5">
          <Logo className="size-8" />
          <span className="titulo-display font-semibold">{estudio}</span>
        </div>
        <div className="flex items-center">
          <BotonTemaMovil />
          <BotonIcono icono={LogOut} etiqueta="Cerrar sesión" onClick={() => void signOut()} />
        </div>
      </header>

      <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-5 md:px-8 md:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      <NavegacionMovil menu={menu} actual={actual} onCambiar={onCambiar} />
      </div>
    </div>
  );
}

function NavegacionMovil<T extends string>({
  menu,
  actual,
  onCambiar,
}: {
  menu: ItemMenu<T>[];
  actual: T;
  onCambiar: (id: T) => void;
}) {
  const [masAbierto, setMasAbierto] = useState(false);
  const principales = menu.length > 5 ? menu.slice(0, 4) : menu;
  const resto = menu.length > 5 ? menu.slice(4) : [];
  const enResto = resto.some((m) => m.id === actual);

  const boton = (activo: boolean, Icono: LucideIcon, texto: string, onClick: () => void, key: string) => (
    <button
      key={key}
      onClick={onClick}
      aria-current={activo ? "page" : undefined}
      className={`flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 py-2.5 text-[10px] font-semibold leading-tight ${activo ? "text-acento" : "text-suave"}`}
    >
      <Icono className="size-5 shrink-0" strokeWidth={activo ? 2.2 : 1.8} />
      <span className="w-full truncate text-center">{texto}</span>
    </button>
  );

  return (
    <div className="relative z-40 shrink-0 md:hidden">
      {masAbierto && (
        <>
          <div className="fixed inset-0 z-40 bg-black/30" onClick={() => setMasAbierto(false)} />
          <div className="absolute inset-x-3 bottom-full z-50 mb-2 animate-subir rounded-3xl border border-borde bg-superficie p-2 shadow-2xl">
            {resto.map(({ id, texto, icono: Icono }) => (
              <button
                key={id}
                onClick={() => {
                  onCambiar(id);
                  setMasAbierto(false);
                }}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold ${
                  actual === id ? "bg-marca-500/10 text-acento" : "text-texto hover:bg-superficie-2"
                }`}
              >
                <Icono className="size-5" />
                {texto}
              </button>
            ))}
          </div>
        </>
      )}
      <nav className="relative z-50 flex border-t border-borde bg-superficie px-1 pb-[env(safe-area-inset-bottom)]">
        {principales.map(({ id, texto, icono }) =>
          boton(actual === id && !masAbierto, icono, texto, () => {
            onCambiar(id);
            setMasAbierto(false);
          }, id),
        )}
        {resto.length > 0 && boton(enResto || masAbierto, MoreHorizontal, "Más", () => setMasAbierto(!masAbierto), "mas")}
      </nav>
    </div>
  );
}

export function Titulo({
  children,
  subtitulo,
  accion,
}: {
  children: ReactNode;
  subtitulo?: ReactNode;
  accion?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="titulo-display text-2xl font-semibold sm:text-3xl md:text-4xl">{children}</h1>
        {subtitulo && <p className="mt-1 text-sm text-tenue">{subtitulo}</p>}
      </div>
      {accion && <div className="flex flex-wrap items-center gap-2">{accion}</div>}
    </div>
  );
}
