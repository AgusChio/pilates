import type { LucideIcon } from "lucide-react";
import {
  CalendarPlus,
  CircleHelp,
  KeyRound,
  Phone,
  ShieldCheck,
  UserPlus,
  Wallet,
} from "lucide-react";
import { Titulo } from "../components/AppShell";

type RolAyuda = "admin" | "profe" | "clienta";

const COMUN: { icono: LucideIcon; titulo: string; texto: string }[] = [
  {
    icono: ShieldCheck,
    titulo: "Nadie se registra solo",
    texto: "La cuenta la crea la administración del estudio. Te pasan el DNI, que es tu usuario, y una clave temporal.",
  },
  {
    icono: KeyRound,
    titulo: "La primera vez cambiás la clave",
    texto: "Al entrar con la clave temporal, la app te pide una contraseña nueva de al menos 10 caracteres. La temporal deja de servir.",
  },
];

const POR_ROL: Record<RolAyuda, { icono: LucideIcon; titulo: string; texto: string }[]> = {
  admin: [
    {
      icono: UserPlus,
      titulo: "Crear una clienta",
      texto: "En Clientas, tocá Nueva clienta. Cargá nombre, DNI, teléfono y una clave temporal (puede ser corta, por ejemplo 1234). Pasale esos datos: entra con el DNI y esa clave, y ahí elige la suya.",
    },
    {
      icono: UserPlus,
      titulo: "Crear un profe",
      texto: "En Profes es igual: nombre, DNI y clave temporal. Con eso ve solo sus clases y puede marcar presente o ausente. El teléfono de cada alumna abre WhatsApp.",
    },
    {
      icono: KeyRound,
      titulo: "Si alguien olvida la contraseña",
      texto: "Abrí la ficha de la clienta o del profe y dale una clave temporal nueva. La próxima vez que entre tiene que elegir otra.",
    },
    {
      icono: Wallet,
      titulo: "Mensualidad",
      texto: "En la ficha, Registrá el pago y el plan. Sin una mensualidad vigente la clienta no puede reservar. Unos días antes del vencimiento la vas a ver en Por vencer.",
    },
    {
      icono: CalendarPlus,
      titulo: "Horarios y reservas",
      texto: "En Horarios definís el día, la hora, cuánto dura, cuántas camas hay y qué profe la da. Cada clienta puede tener una sola clase por día: para cambiar de horario, primero cancela. Desde la Agenda podés anotar a alguien a mano.",
    },
  ],
  profe: [
    {
      icono: CalendarPlus,
      titulo: "Tu agenda",
      texto: "En Agenda ves las clases que te asignaron. Entrá a una clase para marcar presente o ausente. No podés cancelar una reserva: eso lo hace el estudio.",
    },
    {
      icono: Phone,
      titulo: "Hablar con una alumna",
      texto: "En la clase y en Alumnas, el teléfono es un enlace a WhatsApp. Ahí también ves cuántas clases hizo y si tiene la cuota al día.",
    },
  ],
  clienta: [
    {
      icono: CalendarPlus,
      titulo: "Reservar",
      texto: "Elegí el día y la clase, y tocá Reservar. Solo podés tener una clase por día. Si querés otro horario, cancelá la que ya tenés y reservá de nuevo.",
    },
    {
      icono: Wallet,
      titulo: "Si no te deja reservar",
      texto: "Hace falta una mensualidad vigente. Si dice que está vencida o que no hay pago, avisale al estudio para que lo registre.",
    },
    {
      icono: Phone,
      titulo: "Tu clave",
      texto: "Si te olvidaste la contraseña, pedile al estudio una clave nueva. No se puede crear otra cuenta con el mismo DNI.",
    },
  ],
};

export default function Ayuda({ rol }: { rol: RolAyuda }) {
  const secciones = [...COMUN, ...POR_ROL[rol]];
  return (
    <div>
      <Titulo subtitulo="Cómo se usa el estudio, en corto.">Ayuda</Titulo>
      <div className="grid gap-3">
        {secciones.map(({ icono: Icono, titulo, texto }) => (
          <section key={titulo} className="flex gap-3 rounded-2xl border border-borde bg-superficie p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-marca-500/10 text-acento">
              <Icono className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-semibold">{titulo}</h2>
              <p className="mt-1 text-sm leading-relaxed text-tenue">{texto}</p>
            </div>
          </section>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-2 text-xs text-suave">
        <CircleHelp className="size-3.5" />
        Tu usuario es el DNI, sin puntos.
      </p>
    </div>
  );
}
