import { useEffect, useSyncExternalStore } from "react";

export type Tema = "claro" | "oscuro" | "sistema";

const oyentes = new Set<() => void>();
let actual: Tema = (localStorage.getItem("tema") as Tema | null) ?? "sistema";

function aplicar() {
  const oscuro =
    actual === "oscuro" || (actual === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", oscuro);
}

function setTema(t: Tema) {
  actual = t;
  localStorage.setItem("tema", t);
  aplicar();
  oyentes.forEach((o) => o());
}

function suscribir(o: () => void) {
  oyentes.add(o);
  return () => oyentes.delete(o);
}

export function useTema() {
  const tema = useSyncExternalStore(suscribir, () => actual);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", aplicar);
    return () => mq.removeEventListener("change", aplicar);
  }, []);
  return { tema, setTema };
}
