import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import Acceso from "./pages/Acceso";
import CompletarRegistro from "./pages/CompletarRegistro";
import ElegirContrasena from "./pages/ElegirContrasena";
import AdminApp from "./pages/admin/AdminApp";
import ProfeApp from "./pages/profe/ProfeApp";
import ClientaApp from "./pages/clienta/ClientaApp";
import { Cargando } from "./ui";

export default function App() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const yo = useQuery(api.usuarios.yo, isAuthenticated ? {} : "skip");

  if (isLoading || (isAuthenticated && yo === undefined)) return <Cargando />;
  if (!isAuthenticated || !yo) return <Acceso />;
  if (yo.debeCambiarClave) return <ElegirContrasena nombre={yo.nombre ?? undefined} />;
  if (!yo.registroCompleto) return <CompletarRegistro />;
  if (yo.rol === "admin") return <AdminApp yo={yo} />;
  if (yo.rol === "profe") return <ProfeApp yo={yo} />;
  return <ClientaApp yo={yo} />;
}
