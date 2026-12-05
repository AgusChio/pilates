import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { CircleAlert, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { api } from "../../convex/_generated/api";
import Logo from "../components/Logo";
import { Boton, Campo, mensajeError } from "../ui";

export default function ElegirContrasena({ nombre }: { nombre?: string }) {
  const establecer = useMutation(api.usuarios.establecerClaveNueva);
  const { signOut } = useAuthActions();
  const [nueva, setNueva] = useState("");
  const [repetir, setRepetir] = useState("");
  const [ver, setVer] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (nueva.length < 10) {
      setError("La contraseña debe tener al menos 10 caracteres");
      return;
    }
    if (nueva !== repetir) {
      setError("Las contraseñas no coinciden");
      return;
    }
    setEnviando(true);
    try {
      await establecer({ nueva });
    } catch (err) {
      setError(mensajeError(err));
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={enviar} className="w-full max-w-sm space-y-4 rounded-3xl border border-borde bg-superficie p-7">
        <Logo className="size-11" />
        <div>
          <h1 className="titulo-display text-2xl font-semibold">
            {nombre ? `Hola, ${nombre.split(" ")[0]}` : "Elegí tu contraseña"}
          </h1>
          <p className="mt-1 text-sm text-tenue">
            Para seguir, elegí una contraseña nueva que solo sepas vos. La clave con la que entraste deja de servir.
          </p>
        </div>
        <Campo label="Nueva contraseña" ayuda="Mínimo 10 caracteres">
          <div className="relative">
            <input
              className="input pr-11"
              type={ver ? "text" : "password"}
              autoComplete="new-password"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              autoFocus
              required
            />
            <button
              type="button"
              onClick={() => setVer(!ver)}
              aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-suave hover:text-texto"
            >
              {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Campo>
        <Campo label="Repetir contraseña">
          <input
            className="input"
            type={ver ? "text" : "password"}
            autoComplete="new-password"
            value={repetir}
            onChange={(e) => setRepetir(e.target.value)}
            required
          />
        </Campo>
        {error && (
          <p className="flex gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <Boton type="submit" icono={ShieldCheck} cargando={enviando}>
            Guardar contraseña
          </Boton>
          <Boton type="button" variante="fantasma" onClick={() => void signOut()}>
            Salir
          </Boton>
        </div>
      </form>
    </div>
  );
}
