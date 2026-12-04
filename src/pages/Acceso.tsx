import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { CalendarCheck, CircleAlert, CreditCard, Eye, EyeOff, Users } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { normalizarDni } from "../../convex/lib/util";
import Logo from "../components/Logo";
import { SelectorTema } from "../components/AppShell";
import { Boton, Campo, Segmentos } from "../ui";

export const CLAVE_REGISTRO_PENDIENTE = "registroPendiente";

// Mínimo del componente de contraseñas: con menos caracteres solo puede ser una clave temporal.
const MIN_CLAVE_DEFINITIVA = 8;

function traducirError(error: string) {
  switch (error) {
    case "USER_NOT_FOUND":
      return "No hay ninguna cuenta con ese DNI. ¿Querés crear una?";
    case "INVALID_CREDENTIALS":
      return "Usuario o contraseña incorrectos";
    case "BLOQUEADA":
      return "La clave temporal se bloqueó por demasiados intentos. Pedile al estudio una nueva.";
    case "RATE_LIMITED":
      return "Demasiados intentos. Esperá unos minutos.";
    case "USERNAME_TAKEN":
      return "Ya existe una cuenta con ese DNI. Iniciá sesión.";
    case "PASSWORD_TOO_SHORT":
      return `La contraseña debe tener al menos ${DEFAULT_MIN_PASSWORD_LENGTH} caracteres`;
    case "PASSWORD_TOO_COMMON":
      return "Esa contraseña es muy común, elegí otra";
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "La contraseña no puede empezar ni terminar con espacios";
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
  const [modo, setModo] = useState<"ingresar" | "registrarse">("ingresar");
  const config = useQuery(api.config.obtener);
  const { signIn, pending: ingresando } = useSignInWithUsernamePassword(api.auth);
  const { signUp, pending: registrando } = useSignUpWithUsernamePassword(api.auth);
  const [dni, setDni] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ingresarConClaveTemporal = useMutation(api.auth.signInConClaveTemporal);
  const { setSession } = useAuthActions();
  const [ingresandoTemporal, setIngresandoTemporal] = useState(false);
  const pending = ingresando || registrando || ingresandoTemporal;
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
    if (modo === "ingresar") {
      if (!username) return;
      await ingresar(username);
      return;
    }
    if (!/^\d{6,9}$/.test(username)) {
      setError("Ingresá un DNI válido (solo números)");
      return;
    }
    if (password !== password2) {
      setError("Las contraseñas no coinciden");
      return;
    }
    sessionStorage.setItem(CLAVE_REGISTRO_PENDIENTE, JSON.stringify({ nombre, telefono }));
    const r = await signUp({ username, password });
    if (r.status !== "complete") {
      sessionStorage.removeItem(CLAVE_REGISTRO_PENDIENTE);
      setError(traducirError(r.userError.error));
    }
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
          <h1 className="titulo-display text-3xl font-semibold">
            {modo === "ingresar" ? "Hola de nuevo" : "Creá tu cuenta"}
          </h1>
          <p className="mb-6 mt-1 text-sm text-tenue">
            {modo === "ingresar" ? "Ingresá con tu DNI y contraseña." : "Te lleva menos de un minuto."}
          </p>
          <Segmentos
            opciones={[["ingresar", "Ingresar"], ["registrarse", "Crear cuenta"]] as const}
            valor={modo}
            onCambiar={(m) => {
              setModo(m);
              setError(null);
            }}
          />
          <form onSubmit={enviar} className="mt-6 space-y-4">
            {modo === "registrarse" && (
              <>
                <Campo label="Nombre y apellido">
                  <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" required />
                </Campo>
                <Campo label="Teléfono (WhatsApp)">
                  <input className="input" type="tel" placeholder="11 2345 6789" value={telefono} onChange={(e) => setTelefono(e.target.value)} autoComplete="tel" required />
                </Campo>
              </>
            )}
            <Campo label={modo === "ingresar" ? "DNI o usuario" : "DNI"}>
              <input
                className="input"
                id="username"
                name="username"
                inputMode={modo === "ingresar" ? "text" : "numeric"}
                autoCapitalize="none"
                autoComplete="username"
                placeholder={modo === "ingresar" ? "DNI sin puntos" : "Sin puntos"}
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                required
              />
            </Campo>
            <Campo label="Contraseña" ayuda={modo === "registrarse" ? `Mínimo ${DEFAULT_MIN_PASSWORD_LENGTH} caracteres` : undefined}>
              <div className="relative">
                <input
                  className="input pr-11"
                  id="password"
                  name="password"
                  type={verClave ? "text" : "password"}
                  autoComplete={modo === "ingresar" ? "current-password" : "new-password"}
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
            {modo === "registrarse" && (
              <Campo label="Repetir contraseña">
                <input
                  className="input"
                  type={verClave ? "text" : "password"}
                  autoComplete="new-password"
                  value={password2}
                  onChange={(e) => setPassword2(e.target.value)}
                  required
                />
              </Campo>
            )}
            {error && (
              <p className="flex items-start gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
                <CircleAlert className="mt-0.5 size-4 shrink-0" />
                {error}
              </p>
            )}
            <Boton type="submit" cargando={pending} className="h-11 w-full">
              {modo === "ingresar" ? "Ingresar" : "Crear cuenta"}
            </Boton>
          </form>
          <p className="mt-6 text-center text-xs text-suave">
            ¿Te olvidaste la contraseña? Pedile al estudio que te asigne una nueva.
          </p>
        </div>
      </div>
    </div>
  );
}
