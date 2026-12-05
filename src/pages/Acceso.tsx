import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { CalendarCheck, CircleAlert, CreditCard, Eye, EyeOff, Users } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { normalizarDni } from "../../convex/lib/util";
import Logo from "../components/Logo";
import { SelectorTema } from "../components/AppShell";
import { Boton, Campo } from "../ui";

// Mínimo del componente de contraseñas: con menos caracteres solo puede ser una clave temporal.
const MIN_CLAVE_DEFINITIVA = 8;

function traducirError(error: string) {
  switch (error) {
    case "USER_NOT_FOUND":
      return "No hay nadie dado de alta con ese DNI. Pedile al estudio que te cargue.";
    case "INVALID_CREDENTIALS":
      return "Usuario o contraseña incorrectos";
    case "BLOQUEADA":
      return "La clave temporal se bloqueó por demasiados intentos. Pedile al estudio una nueva.";
    case "RATE_LIMITED":
      return "Demasiados intentos. Esperá unos minutos.";
    default:
      return "No se pudo completar. Revisá los datos y probá de nuevo.";
  }
}

const BENEFICIOS = [
  { icono: CalendarCheck, texto: "Reservá tu cama en segundos" },
  { icono: CreditCard, texto: "Mirá cuándo vence tu mensualidad" },
  { icono: Users, texto: "Profes y estudio conectados con vos" },
];

export default function Acceso() {
  const config = useQuery(api.config.obtener);
  const { signIn, pending: ingresando } = useSignInWithUsernamePassword(api.auth);
  const [dni, setDni] = useState("");
  const [password, setPassword] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ingresarConClaveTemporal = useMutation(api.auth.signInConClaveTemporal);
  const { setSession } = useAuthActions();
  const [ingresandoTemporal, setIngresandoTemporal] = useState(false);
  const pending = ingresando || ingresandoTemporal;
  const estudio = config?.nombreEstudio ?? "Pilates Studio";

  async function ingresar(username: string) {
    if (password.length >= MIN_CLAVE_DEFINITIVA) {
      const r = await signIn({ username, password });
      if (r.status === "complete") return;
      if (r.userError.error === "RATE_LIMITED") {
        setError(traducirError(r.userError.error));
        return;
      }
    }
    setIngresandoTemporal(true);
    try {
      const r = await ingresarConClaveTemporal({ username, clave: password });
      if (r.status === "complete") await setSession(r.tokens);
      else setError(traducirError(r.error));
    } catch {
      setError(traducirError(""));
    } finally {
      setIngresandoTemporal(false);
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const esDni = /^[\d.\s-]+$/.test(dni.trim());
    const username = esDni ? normalizarDni(dni) : dni.trim().toLowerCase();
    if (!username) return;
    await ingresar(username);
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-marca-700 via-marca-800 to-marca-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 size-[28rem] rounded-full bg-white/5" />
        <div className="absolute -bottom-40 -left-20 size-[32rem] rounded-full bg-white/5" />
        <div className="relative flex items-center gap-3">
          <Logo className="size-11" />
          <span className="titulo-display text-2xl font-semibold">{estudio}</span>
        </div>
        <div className="relative max-w-md">
          <h2 className="titulo-display text-5xl font-semibold leading-[1.1]">Movimiento, fuerza y calma.</h2>
          <ul className="mt-10 space-y-4">
            {BENEFICIOS.map(({ icono: Icono, texto }) => (
              <li key={texto} className="flex items-center gap-3 text-white/85">
                <span className="flex size-9 items-center justify-center rounded-xl bg-white/10">
                  <Icono className="size-4" />
                </span>
                {texto}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/50">© {new Date().getFullYear()} {estudio}</p>
      </div>

      <div className="relative flex items-center justify-center p-5 sm:p-10">
        <div className="absolute right-5 top-5 w-32">
          <SelectorTema />
        </div>
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo className="size-12" />
          </div>
          <h1 className="titulo-display text-3xl font-semibold">Hola de nuevo</h1>
          <p className="mb-6 mt-1 text-sm text-tenue">Ingresá con tu DNI y la clave que te dio el estudio.</p>
          <form onSubmit={enviar} className="space-y-4">
            <Campo label="DNI o usuario">
              <input
                className="input"
                id="username"
                name="username"
                autoCapitalize="none"
                autoComplete="username"
                placeholder="DNI sin puntos"
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                required
              />
            </Campo>
            <Campo label="Contraseña">
              <div className="relative">
                <input
                  className="input pr-11"
                  id="password"
                  name="password"
                  type={verClave ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setVerClave(!verClave)}
                  aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-suave hover:text-texto"
                >
                  {verClave ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Campo>
            {error && (
              <p className="flex items-start gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
                <CircleAlert className="mt-0.5 size-4 shrink-0" />
                {error}
              </p>
            )}
            <Boton type="submit" cargando={pending} className="h-11 w-full">
              Ingresar
            </Boton>
          </form>
          <p className="mt-6 text-center text-xs text-suave">
            El alta la da el estudio. Si no podés entrar o te olvidaste la clave, pedila ahí.
          </p>
        </div>
      </div>
    </div>
  );
}
