import { ConvexError } from "convex/values";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { AlertTriangle, CheckCircle2, CircleAlert, Loader2, X, type LucideIcon } from "lucide-react";
import type { EstadoMensualidad } from "../convex/lib/mensualidad";

export function mensajeError(e: unknown) {
  if (e instanceof ConvexError) return String(e.data);
  return "Ocurrió un error inesperado. Probá de nuevo.";
}

/* ---------- Toasts ---------- */

type Toast = { id: number; texto: string; tipo: "ok" | "error" };
const ToastContext = createContext<(texto: string, tipo?: Toast["tipo"]) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const mostrar = useCallback((texto: string, tipo: Toast["tipo"] = "ok") => {
    const id = Math.random();
    setToasts((t) => [...t, { id, texto, tipo }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  return (
    <ToastContext.Provider value={mostrar}>
      <ConfirmProvider>{children}</ConfirmProvider>
      <div className="pointer-events-none fixed inset-x-4 bottom-20 z-[70] flex flex-col items-center gap-2 md:bottom-6 md:left-auto md:right-6 md:items-end">
        {toasts.map((t) => {
          const Icono = t.tipo === "ok" ? CheckCircle2 : CircleAlert;
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex w-full max-w-sm animate-subir items-start gap-3 rounded-2xl border border-borde bg-superficie px-4 py-3 text-sm shadow-xl shadow-black/5"
            >
              <Icono className={`mt-0.5 size-4 shrink-0 ${t.tipo === "ok" ? "text-emerald-500" : "text-red-500"}`} />
              <span>{t.texto}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/** Ejecuta una acción mostrando un toast con el resultado. */
export function useAccion() {
  const toast = useToast();
  const [cargando, setCargando] = useState(false);
  const ejecutar = useCallback(
    async (fn: () => Promise<unknown>, exito?: string) => {
      setCargando(true);
      try {
        await fn();
        if (exito) toast(exito);
        return true;
      } catch (e) {
        toast(mensajeError(e), "error");
        return false;
      } finally {
        setCargando(false);
      }
    },
    [toast],
  );
  return { ejecutar, cargando };
}

/* ---------- Confirmación ---------- */

type PedidoConfirmacion = { titulo: string; mensaje?: string; confirmar?: string; peligro?: boolean };
const ConfirmContext = createContext<(p: PedidoConfirmacion) => Promise<boolean>>(async () => false);

function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pedido, setPedido] = useState<PedidoConfirmacion | null>(null);
  const resolver = useRef<(v: boolean) => void>(() => {});
  const confirmar = useCallback((p: PedidoConfirmacion) => {
    setPedido(p);
    return new Promise<boolean>((res) => (resolver.current = res));
  }, []);
  const cerrar = (v: boolean) => {
    resolver.current(v);
    setPedido(null);
  };
  return (
    <ConfirmContext.Provider value={confirmar}>
      {children}
      {pedido && (
        <Modal titulo={pedido.titulo} onCerrar={() => cerrar(false)} ancho="max-w-sm">
          <div className="flex gap-3">
            {pedido.peligro && (
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-500/10">
                <AlertTriangle className="size-5 text-red-500" />
              </div>
            )}
            {pedido.mensaje && <p className="text-sm text-tenue">{pedido.mensaje}</p>}
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Boton variante="fantasma" onClick={() => cerrar(false)}>
              Volver
            </Boton>
            <Boton variante={pedido.peligro ? "peligro" : "primario"} onClick={() => cerrar(true)} autoFocus>
              {pedido.confirmar ?? "Confirmar"}
            </Boton>
          </div>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export const useConfirmar = () => useContext(ConfirmContext);

/* ---------- Controles ---------- */

type Variante = "primario" | "secundario" | "peligro" | "fantasma" | "suave";
const estilos: Record<Variante, string> = {
  primario: "bg-marca-600 text-white shadow-sm shadow-marca-900/20 hover:bg-marca-700 dark:bg-marca-500 dark:hover:bg-marca-600",
  secundario: "border border-borde bg-superficie text-texto hover:bg-superficie-2",
  peligro: "bg-red-600 text-white hover:bg-red-700",
  fantasma: "text-tenue hover:bg-superficie-2 hover:text-texto",
  suave: "bg-marca-500/10 text-acento hover:bg-marca-500/20",
};

export function Boton({
  variante = "primario",
  chico,
  icono: Icono,
  cargando,
  className = "",
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante;
  chico?: boolean;
  icono?: LucideIcon;
  cargando?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={disabled || cargando}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${
        chico ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm"
      } ${estilos[variante]} ${className}`}
    >
      {cargando ? (
        <Loader2 className={`${chico ? "size-3.5" : "size-4"} animate-spin`} />
      ) : (
        Icono && <Icono className={chico ? "size-3.5" : "size-4"} />
      )}
      {children}
    </button>
  );
}

export function BotonIcono({
  icono: Icono,
  etiqueta,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { icono: LucideIcon; etiqueta: string }) {
  return (
    <button
      {...props}
      aria-label={etiqueta}
      title={etiqueta}
      className={`inline-flex size-9 items-center justify-center rounded-xl text-tenue transition hover:bg-superficie-2 hover:text-texto disabled:opacity-50 ${className}`}
    >
      <Icono className="size-4" />
    </button>
  );
}

export function Tarjeta({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`min-w-0 rounded-3xl border border-borde bg-superficie p-5 ${className}`}>{children}</div>;
}

export function TituloTarjeta({ icono: Icono, children, extra }: { icono?: LucideIcon; children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 font-semibold">
        {Icono && <Icono className="size-4 text-acento" />}
        {children}
      </h3>
      {extra}
    </div>
  );
}

export function Campo({ label, children, ayuda }: { label: string; children: ReactNode; ayuda?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {ayuda && <span className="mt-1.5 block text-xs text-suave">{ayuda}</span>}
    </label>
  );
}

export function Interruptor({ activo, onCambiar, children }: { activo: boolean; onCambiar: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" onClick={() => onCambiar(!activo)} className="flex items-center gap-3 text-sm">
      <span className={`relative h-6 w-10 rounded-full transition ${activo ? "bg-marca-500" : "bg-superficie-2 ring-1 ring-borde"}`}>
        <span className={`absolute top-1 size-4 rounded-full bg-white shadow transition-all ${activo ? "left-5" : "left-1"}`} />
      </span>
      {children}
    </button>
  );
}

export function Modal({
  titulo,
  subtitulo,
  onCerrar,
  children,
  ancho = "max-w-lg",
}: {
  titulo: ReactNode;
  subtitulo?: ReactNode;
  onCerrar: () => void;
  children: ReactNode;
  ancho?: string;
}) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-start sm:p-4 sm:pt-[8vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}
    >
      <div className={`flex max-h-[100dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-borde bg-superficie shadow-2xl sm:max-h-[85dvh] sm:rounded-3xl ${ancho}`}>
        <div className="flex shrink-0 items-start justify-between gap-4 px-5 pb-2 pt-5">
          <div className="min-w-0">
            <h3 className="titulo-display truncate text-xl font-semibold">{titulo}</h3>
            {subtitulo && <div className="mt-0.5 truncate text-sm text-tenue">{subtitulo}</div>}
          </div>
          <BotonIcono icono={X} etiqueta="Cerrar" onClick={onCerrar} className="-mr-2" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">{children}</div>
      </div>
    </div>
  );
}

const ESTADOS: Record<EstadoMensualidad, { texto: string; clase: string; punto: string }> = {
  al_dia: { texto: "Al día", clase: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400", punto: "bg-emerald-500" },
  por_vencer: { texto: "Por vencer", clase: "bg-amber-500/10 text-amber-700 dark:text-amber-400", punto: "bg-amber-500" },
  vencida: { texto: "Vencida", clase: "bg-red-500/10 text-red-700 dark:text-red-400", punto: "bg-red-500" },
  sin_pago: { texto: "Sin pagos", clase: "bg-superficie-2 text-tenue", punto: "bg-suave" },
};

export function EstadoBadge({ estado }: { estado: EstadoMensualidad }) {
  const e = ESTADOS[estado];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${e.clase}`}>
      <span className={`size-1.5 rounded-full ${e.punto}`} />
      {e.texto}
    </span>
  );
}

export function Etiqueta({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full bg-superficie-2 px-2.5 py-1 text-xs font-medium text-tenue ${className}`}>{children}</span>;
}

export function Cargando() {
  return (
    <div className="flex justify-center p-12">
      <Loader2 className="size-6 animate-spin text-acento" />
    </div>
  );
}

export function Vacio({ icono: Icono, children }: { icono?: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-borde px-6 py-8 text-center text-sm text-tenue">
      {Icono && <Icono className="size-6 text-suave" strokeWidth={1.5} />}
      {children}
    </div>
  );
}

export function Ocupacion({ ocupadas, camas, ancho = "w-16" }: { ocupadas: number; camas: number; ancho?: string }) {
  const pct = camas ? Math.min(100, (ocupadas / camas) * 100) : 0;
  const color = pct >= 100 ? "bg-red-500" : pct >= 75 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div className="flex items-center gap-2">
      <div className={`h-1.5 ${ancho} overflow-hidden rounded-full bg-superficie-2`}>
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs tabular-nums text-tenue">
        {ocupadas}/{camas}
      </span>
    </div>
  );
}

const COLORES_AVATAR = ["#b96e55", "#6d9c8a", "#7c83c9", "#c9a050", "#c46a9b", "#5a9bc4"];

export function Avatar({ nombre, color, tamano = "size-10" }: { nombre: string; color?: string; tamano?: string }) {
  const iniciales = nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  const fondo = color ?? COLORES_AVATAR[[...nombre].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORES_AVATAR.length];
  return (
    <div
      className={`${tamano} flex shrink-0 items-center justify-center rounded-full text-xs font-bold text-white`}
      style={{ background: fondo }}
    >
      {iniciales || "?"}
    </div>
  );
}

export function Segmentos<T extends string>({
  opciones,
  valor,
  onCambiar,
}: {
  opciones: readonly (readonly [T, string])[];
  valor: T;
  onCambiar: (v: T) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-2xl bg-superficie-2 p-1 text-sm font-semibold">
      {opciones.map(([id, texto]) => (
        <button
          key={id}
          type="button"
          onClick={() => onCambiar(id)}
          className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 transition ${
            valor === id ? "bg-superficie text-texto shadow-sm" : "text-tenue hover:text-texto"
          }`}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}

export const METODOS = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  mercadopago: "Mercado Pago",
  tarjeta: "Tarjeta",
  otro: "Otro",
} as const;
