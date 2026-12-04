import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { Search } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Avatar } from "../ui";

export default function SelectorClienta({
  onElegir,
  excluir = [],
}: {
  onElegir: (id: Id<"clientas">) => void;
  excluir?: Id<"clientas">[];
}) {
  const opciones = useQuery(api.clientas.opciones);
  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState(false);

  const filtradas = useMemo(() => {
    const t = texto.toLowerCase().trim();
    return (opciones ?? [])
      .filter((c) => !excluir.includes(c._id))
      .filter((c) => !t || c.nombre.toLowerCase().includes(t) || c.dni.includes(t))
      .slice(0, 8);
  }, [opciones, texto, excluir]);

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-suave" />
      <input
        className="input pl-10"
        placeholder="Buscar clienta por nombre o DNI"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setAbierto(true);
        }}
        onFocus={() => setAbierto(true)}
        onBlur={() => setTimeout(() => setAbierto(false), 150)}
      />
      {abierto && filtradas.length > 0 && (
        <ul className="absolute z-10 mt-2 max-h-72 w-full animate-aparecer overflow-y-auto rounded-2xl border border-borde bg-superficie p-1 shadow-xl">
          {filtradas.map((c) => (
            <li key={c._id}>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm hover:bg-superficie-2"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onElegir(c._id);
                  setTexto("");
                  setAbierto(false);
                }}
              >
                <Avatar nombre={c.nombre} tamano="size-7" />
                <span className="flex-1 font-medium">{c.nombre}</span>
                <span className="text-xs text-suave">DNI {c.dni}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
