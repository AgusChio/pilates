import { useState } from "react";
import { useMutation } from "convex/react";
import { Lock, Save, UserRound } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Yo } from "../tipos";
import { Boton, Campo, Tarjeta, TituloTarjeta, useAccion } from "../ui";
import CambiarContrasena from "./CambiarContrasena";
import { SelectorTema } from "./AppShell";

export default function MiCuenta({ yo, telefonoInicial }: { yo: Yo; telefonoInicial: string }) {
  const actualizar = useMutation(api.usuarios.actualizarMisDatos);
  const { ejecutar, cargando } = useAccion();
  const [nombre, setNombre] = useState(yo.nombre ?? "");
  const [telefono, setTelefono] = useState(telefonoInicial);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Tarjeta>
        <TituloTarjeta icono={UserRound}>Mis datos</TituloTarjeta>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void ejecutar(() => actualizar({ nombre, telefono }), "Datos guardados");
          }}
        >
          <Campo label="DNI">
            <input className="input" value={yo.dni ?? ""} disabled />
          </Campo>
          <Campo label="Nombre y apellido">
            <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
          </Campo>
          <Campo label="Teléfono">
            <input className="input" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
          </Campo>
          <Boton type="submit" icono={Save} cargando={cargando}>
            Guardar
          </Boton>
        </form>
      </Tarjeta>
      <div className="space-y-5">
        <Tarjeta>
          <TituloTarjeta icono={Lock}>Contraseña</TituloTarjeta>
          <CambiarContrasena />
        </Tarjeta>
        <Tarjeta>
          <TituloTarjeta>Apariencia</TituloTarjeta>
          <div className="max-w-xs">
            <SelectorTema />
          </div>
        </Tarjeta>
      </div>
    </div>
  );
}
