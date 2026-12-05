import { useAuthActions } from "@convex-dev/auth/react";
import { CircleAlert } from "lucide-react";
import Logo from "../components/Logo";
import { Boton } from "../ui";

export default function CompletarRegistro() {
  const { signOut } = useAuthActions();

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4 rounded-3xl border border-borde bg-superficie p-7">
        <Logo className="size-11" />
        <h1 className="titulo-display text-2xl font-semibold">Falta el alta</h1>
        <p className="flex gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          El alta la da el estudio. Pediles que te carguen con tu DNI.
        </p>
        <Boton type="button" variante="fantasma" onClick={() => void signOut()}>
          Salir
        </Boton>
      </div>
    </div>
  );
}
