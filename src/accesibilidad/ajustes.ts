import { useEffect, useState } from "react";

export type Contraste = "normal" | "oscuro" | "amarillo";
export type Daltonismo = "ninguno" | "protanopia" | "deuteranopia" | "tritanopia" | "acromatopsia";

export interface Ajustes {
  texto: number; // % del tamaño base
  contraste: Contraste;
  daltonismo: Daltonismo;
  fuenteLegible: boolean;
  espaciado: boolean;
  enlaces: boolean;
  cursor: boolean;
  pausar: boolean;
  regla: boolean;
  foco: boolean;
}

export const INICIALES: Ajustes = {
  texto: 100,
  contraste: "normal",
  daltonismo: "ninguno",
  fuenteLegible: false,
  espaciado: false,
  enlaces: false,
  cursor: false,
  pausar: false,
  regla: false,
  foco: false,
};

const CLAVE = "tuxpan-a11y-v1";

function leer(): Ajustes {
  try {
    const g = localStorage.getItem(CLAVE);
    if (g) return { ...INICIALES, ...(JSON.parse(g) as Partial<Ajustes>) };
  } catch {
    /* sin almacenamiento: se usan los valores iniciales */
  }
  return {
    ...INICIALES,
    // respeta lo que ya configuró el sistema operativo
    pausar: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
  };
}

export function aplicar(a: Ajustes): void {
  const r = document.documentElement;
  r.style.fontSize = a.texto === 100 ? "" : `${a.texto}%`;
  const marca = (n: string, v: boolean) => (v ? r.setAttribute(n, "") : r.removeAttribute(n));
  r.setAttribute("data-contraste", a.contraste);
  r.setAttribute("data-daltonismo", a.daltonismo);
  marca("data-fuente-legible", a.fuenteLegible);
  marca("data-espaciado", a.espaciado);
  marca("data-enlaces", a.enlaces);
  marca("data-cursor", a.cursor);
  marca("data-pausar", a.pausar);
  marca("data-foco", a.foco);
}

export function useAjustes(): [Ajustes, (cambio: Partial<Ajustes>) => void, () => void] {
  const [a, setA] = useState<Ajustes>(leer);
  useEffect(() => {
    aplicar(a);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(a));
    } catch {
      /* ignorar */
    }
  }, [a]);
  return [a, (c) => setA((p) => ({ ...p, ...c })), () => setA({ ...INICIALES })];
}
