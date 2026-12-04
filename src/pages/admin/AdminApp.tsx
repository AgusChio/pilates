import { useState } from "react";
import {
  CalendarClock,
  CalendarDays,
  GraduationCap,
  LayoutDashboard,
  CircleHelp,
  Settings,
  Tag,
  Users,
  Wallet,
} from "lucide-react";
import AppShell, { type ItemMenu } from "../../components/AppShell";
import AgendaSemanal from "../../components/AgendaSemanal";
import type { Yo } from "../../tipos";
import Panel from "./Panel";
import Clientas from "./Clientas";
import Pagos from "./Pagos";
import Horarios from "./Horarios";
import Profesores from "./Profesores";
import Planes from "./Planes";
import Ajustes from "./Ajustes";
import Ayuda from "../Ayuda";

export type Seccion = "panel" | "agenda" | "clientas" | "pagos" | "horarios" | "profesores" | "planes" | "ajustes" | "ayuda";

const MENU: ItemMenu<Seccion>[] = [
  { id: "panel", texto: "Resumen", icono: LayoutDashboard },
  { id: "agenda", texto: "Agenda", icono: CalendarDays },
  { id: "clientas", texto: "Clientas", icono: Users },
  { id: "pagos", texto: "Pagos", icono: Wallet },
  { id: "horarios", texto: "Horarios", icono: CalendarClock },
  { id: "profesores", texto: "Profes", icono: GraduationCap },
  { id: "planes", texto: "Planes", icono: Tag },
  { id: "ajustes", texto: "Ajustes", icono: Settings },
  { id: "ayuda", texto: "Ayuda", icono: CircleHelp },
];

export default function AdminApp({ yo }: { yo: Yo }) {
  const [seccion, setSeccion] = useState<Seccion>("panel");
  return (
    <AppShell menu={MENU} actual={seccion} onCambiar={setSeccion} nombre={yo.nombre ?? "Admin"} rol="Administración">
      {seccion === "panel" && <Panel irA={setSeccion} />}
      {seccion === "agenda" && <AgendaSemanal esAdmin />}
      {seccion === "clientas" && <Clientas />}
      {seccion === "pagos" && <Pagos />}
      {seccion === "horarios" && <Horarios />}
      {seccion === "profesores" && <Profesores />}
      {seccion === "planes" && <Planes />}
      {seccion === "ajustes" && <Ajustes yoId={yo._id} />}
      {seccion === "ayuda" && <Ayuda rol="admin" />}
    </AppShell>
  );
}
