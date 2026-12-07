import { useSyncExternalStore } from "react";
import csvEjemplo from "./ventas_ejemplo.csv?raw";
import { parsearVentas } from "../utils/csv";
import type { Venta } from "../types/ventas";

export interface EstadoVentas {
  ventas: Venta[];
  origen: "ejemplo" | "importado";
  archivo: string;
  ignoradas: number;
  totalDeclarado: number | null;
  avisos: string[];
}

const CLAVE = "tuxpan-ventas-v3";
const NOMBRE_EJEMPLO = "ventas_ejemplo.csv";

function construir(texto: string, origen: EstadoVentas["origen"], archivo: string): EstadoVentas {
  const r = parsearVentas(texto);
  return { ventas: r.ventas, origen, archivo, ignoradas: r.ignoradas, totalDeclarado: r.totalDeclarado, avisos: r.avisos };
}

function inicial(): EstadoVentas {
  try {
    const raw = localStorage.getItem(CLAVE);
    if (raw) {
      const g = JSON.parse(raw) as { texto: string; archivo: string };
      return construir(g.texto, "importado", g.archivo);
    }
  } catch {
    /* si hay algún problema se usan los datos de ejemplo */
  }
  return construir(csvEjemplo, "ejemplo", NOMBRE_EJEMPLO);
}

let estado: EstadoVentas = inicial();
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((o) => o());

/** Carga un CSV nuevo. Lanza un Error con un mensaje claro si el archivo no es válido. */
export function importarCSV(texto: string, archivo: string): { estado: EstadoVentas; guardado: boolean } {
  const nuevo = construir(texto, "importado", archivo);
  estado = nuevo;
  let guardado = true;
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ texto, archivo }));
  } catch {
    guardado = false; // el archivo es muy grande para guardarse; se usa solo mientras la página esté abierta
  }
  avisar();
  return { estado: nuevo, guardado };
}

export function restablecerEjemplo(): void {
  estado = construir(csvEjemplo, "ejemplo", NOMBRE_EJEMPLO);
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    /* ignorar */
  }
  avisar();
}

const suscribir = (cb: () => void) => {
  oyentes.add(cb);
  return () => {
    oyentes.delete(cb);
  };
};

export const useEstadoVentas = (): EstadoVentas => useSyncExternalStore(suscribir, () => estado);
export const useVentas = (): Venta[] => useEstadoVentas().ventas;
