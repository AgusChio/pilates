import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { KeyRound } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { Boton, Campo, useToast } from "../ui";

const ERRORES: Record<string, string> = {
  INVALID_CREDENTIALS: "La contraseña actual no es correcta",
  RATE_LIMITED: "Demasiados intentos, esperá unos minutos",
  PASSWORD_TOO_SHORT: "La nueva contraseña debe tener al menos 10 caracteres",
  PASSWORD_TOO_COMMON: "La nueva contraseña es demasiado común",
  PASSWORD_HAS_SURROUNDING_WHITESPACE: "La contraseña no puede empezar ni terminar con espacios",
};

export default function CambiarContrasena() {
  const cambiar = useMutation(api.auth.changePassword);
  const toast = useToast();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    const r = await cambiar({ currentPassword: actual, newPassword: nueva });
    setEnviando(false);
    if (r.success) {
      toast("Contraseña actualizada");
      setActual("");
      setNueva("");
    } else {
      toast(ERRORES[r.userError.error] ?? "No se pudo cambiar la contraseña", "error");
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Campo label="Contraseña actual">
        <input className="input" type="password" autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} required />
      </Campo>
      <Campo label="Nueva contraseña" ayuda="Mínimo 10 caracteres">
        <input className="input" type="password" autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} required />
      </Campo>
      <Boton type="submit" variante="secundario" icono={KeyRound} cargando={enviando}>
        Cambiar contraseña
      </Boton>
    </form>
  );
}
