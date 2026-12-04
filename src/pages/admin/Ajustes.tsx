import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Building2, Lock, Palette, Save, ShieldCheck, ShieldOff } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import CambiarContrasena from "../../components/CambiarContrasena";
import { SelectorTema, Titulo } from "../../components/AppShell";
import { Avatar, BotonIcono, Boton, Campo, Cargando, Tarjeta, TituloTarjeta, useAccion, useConfirmar } from "../../ui";

type Config = {
  nombreEstudio: string;
  horasMinCancelacion: number;
  diasAnticipacion: number;
  diasAvisoVencimiento: number;
  diasGracia: number;
};

export default function Ajustes({ yoId }: { yoId: Id<"users"> }) {
  const config = useQuery(api.config.obtener);
  const admins = useQuery(api.usuarios.listarAdmins);
  const guardar = useMutation(api.config.guardar);
  const cambiarAdmin = useMutation(api.usuarios.cambiarAdmin);
  const { ejecutar, cargando } = useAccion();
  const confirmar = useConfirmar();
  const [form, setForm] = useState<Config | null>(null);

  useEffect(() => {
    if (config && !form) {
      const { nombreEstudio, horasMinCancelacion, diasAnticipacion, diasAvisoVencimiento, diasGracia } = config;
      setForm({ nombreEstudio, horasMinCancelacion, diasAnticipacion, diasAvisoVencimiento, diasGracia });
    }
  }, [config, form]);

  if (!form) return <Cargando />;

  const numero = (campo: Exclude<keyof Config, "nombreEstudio">) => ({
    type: "number" as const,
    min: 0,
    className: "input tabular-nums",
    value: form[campo],
    onChange: (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [campo]: Number(e.target.value) }),
  });

  function enviar(e: FormEvent) {
    e.preventDefault();
    void ejecutar(() => guardar(form!), "Ajustes guardados");
  }

  return (
    <div className="space-y-5">
      <Titulo>Ajustes</Titulo>
      <Tarjeta>
        <TituloTarjeta icono={Building2}>Estudio y reglas de reserva</TituloTarjeta>
        <form onSubmit={enviar} className="space-y-5">
          <Campo label="Nombre del estudio">
            <input className="input" value={form.nombreEstudio} onChange={(e) => setForm({ ...form, nombreEstudio: e.target.value })} required />
          </Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="Horas mínimas para cancelar" ayuda="Antes de eso la clienta no puede cancelar sola.">
              <input {...numero("horasMinCancelacion")} />
            </Campo>
            <Campo label="Días de anticipación para reservar" ayuda="Hasta cuántos días adelante ven la agenda.">
              <input {...numero("diasAnticipacion")} />
            </Campo>
            <Campo label="Avisar vencimiento con (días)" ayuda="Aparecen en el resumen como por vencer.">
              <input {...numero("diasAvisoVencimiento")} />
            </Campo>
            <Campo label="Días de gracia tras vencer" ayuda="Pueden seguir reservando unos días con la cuota vencida.">
              <input {...numero("diasGracia")} />
            </Campo>
          </div>
          <Boton type="submit" icono={Save} cargando={cargando}>
            Guardar ajustes
          </Boton>
        </form>
      </Tarjeta>

      <div className="grid gap-5 lg:grid-cols-2">
        <Tarjeta>
          <TituloTarjeta icono={ShieldCheck}>Administradores</TituloTarjeta>
          <ul className="space-y-1">
            {admins?.map((a) => (
              <li key={a._id} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-superficie-2">
                <Avatar nombre={a.nombre} tamano="size-9" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">
                    {a.nombre}
                    {a._id === yoId && <span className="ml-1.5 text-xs font-normal text-suave">(vos)</span>}
                  </div>
                  <div className="text-xs text-suave">DNI {a.dni}</div>
                </div>
                {a._id !== yoId && (
                  <BotonIcono
                    icono={ShieldOff}
                    etiqueta="Quitar acceso de admin"
                    onClick={async () => {
                      if (await confirmar({ titulo: `¿Quitarle el acceso de admin a ${a.nombre}?`, confirmar: "Quitar acceso", peligro: true })) {
                        void ejecutar(() => cambiarAdmin({ userId: a._id, admin: false }), "Acceso quitado");
                      }
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-suave">Para sumar un admin, abrí la ficha de una clienta con cuenta y tocá Hacer admin.</p>
        </Tarjeta>
        <div className="space-y-5">
          <Tarjeta>
            <TituloTarjeta icono={Lock}>Mi contraseña</TituloTarjeta>
            <CambiarContrasena />
          </Tarjeta>
          <Tarjeta>
            <TituloTarjeta icono={Palette}>Apariencia</TituloTarjeta>
            <div className="max-w-xs">
              <SelectorTema />
            </div>
          </Tarjeta>
        </div>
      </div>
    </div>
  );
}
