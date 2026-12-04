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
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-borde bg-superficie px-4 py-5 md:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <Logo />
          <div className="titulo-display min-w-0 truncate text-lg font-semibold leading-tight">{estudio}</div>
        </div>
        <nav className="flex-1 space-y-1">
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

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-borde bg-superficie/85 px-4 py-2.5 backdrop-blur-lg md:hidden">
        <div className="flex items-center gap-2.5">
          <Logo className="size-8" />
          <span className="titulo-display font-semibold">{estudio}</span>
        </div>
        <div className="flex items-center">
          <BotonTemaMovil />
          <BotonIcono icono={LogOut} etiqueta="Cerrar sesión" onClick={() => void signOut()} />
        </div>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      <NavegacionMovil menu={menu} actual={actual} onCambiar={onCambiar} />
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
      className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-semibold ${activo ? "text-acento" : "text-suave"}`}
    >
      <Icono className="size-5" strokeWidth={activo ? 2.2 : 1.8} />
      {texto}
    </button>
  );

  return (
    <>
      {masAbierto && (
        <div className="fixed inset-0 z-40 animate-aparecer bg-black/30 md:hidden" onClick={() => setMasAbierto(false)}>
          <div
            className="absolute inset-x-3 bottom-[76px] animate-subir rounded-3xl border border-borde bg-superficie p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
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
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-borde bg-superficie/90 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden">
        {principales.map(({ id, texto, icono }) =>
          boton(actual === id && !masAbierto, icono, texto, () => {
            onCambiar(id);
            setMasAbierto(false);
          }, id),
        )}
        {resto.length > 0 && boton(enResto || masAbierto, MoreHorizontal, "Más", () => setMasAbierto(!masAbierto), "mas")}
      </nav>
    </>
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
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="titulo-display text-3xl font-semibold md:text-4xl">{children}</h1>
        {subtitulo && <p className="mt-1 text-sm text-tenue">{subtitulo}</p>}
      </div>
      {accion && <div className="flex flex-wrap items-center gap-2">{accion}</div>}
    </div>
  );
}
