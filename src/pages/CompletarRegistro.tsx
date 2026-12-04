import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { CircleAlert } from "lucide-react";
import { api } from "../../convex/_generated/api";
import Logo from "../components/Logo";
import { Boton, Campo, Cargando, mensajeError } from "../ui";
const CLAVE_REGISTRO_PENDIENTE = "registroPendiente";

export default function CompletarRegistro() {
  const completar = useMutation(api.usuarios.completarRegistro);
  const { signOut } = useAuthActions();
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const intentado = useRef(false);

  async function guardar(datos: { nombre: string; telefono: string }) {
    setEnviando(true);
    setError(null);
    try {
      await completar(datos);
      sessionStorage.removeItem(CLAVE_REGISTRO_PENDIENTE);
    } catch (e) {
      setError(mensajeError(e));
      setEnviando(false);
    }
  }

  useEffect(() => {
    if (intentado.current) return;
    intentado.current = true;
    const pendiente = sessionStorage.getItem(CLAVE_REGISTRO_PENDIENTE);
    if (pendiente) {
      const datos = JSON.parse(pendiente) as { nombre: string; telefono: string };
      setNombre(datos.nombre);
      setTelefono(datos.telefono);
      void guardar(datos);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function enviar(e: FormEvent) {
    e.preventDefault();
    void guardar({ nombre, telefono });
  }

  if (enviando && !error) return <Cargando />;

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={enviar} className="w-full max-w-sm space-y-4 rounded-3xl border border-borde bg-superficie p-7">
        <Logo className="size-11" />
        <h1 className="titulo-display text-2xl font-semibold">Completá tus datos</h1>
        <Campo label="Nombre y apellido">
          <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
        </Campo>
        <Campo label="Teléfono">
          <input className="input" value={telefono} onChange={(e) => setTelefono(e.target.value)} required />
        </Campo>
        {error && (
          <p className="flex gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <Boton type="submit" cargando={enviando}>Guardar</Boton>
          <Boton type="button" variante="fantasma" onClick={() => void signOut()}>
            Salir
          </Boton>
        </div>
      </form>
    </div>
  );
}
