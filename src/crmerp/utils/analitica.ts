import type { Venta } from "../types/ventas";

/* ---------- Fechas (todo en UTC para evitar errores de zona horaria) ---------- */

const aUTC = (iso: string): number => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

export const sumarDias = (iso: string, n: number): string => new Date(aUTC(iso) + n * 86400000).toISOString().slice(0, 10);

export const diasEntre = (a: string, b: string): number => Math.round((aUTC(b) - aUTC(a)) / 86400000);

const fmt = (iso: string, o: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat("es-MX", { ...o, timeZone: "UTC" }).format(new Date(aUTC(iso)));

export const mayuscula = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** "12 oct" */
export const fechaCorta = (iso: string): string => fmt(iso, { day: "numeric", month: "short" }).replace(".", "");
/** "12 oct 2026" */
export const fechaMedia = (iso: string): string => fmt(iso, { day: "numeric", month: "short", year: "numeric" }).replace(".", "");
/** "lunes, 12 de octubre de 2026" */
export const fechaLarga = (iso: string): string => fmt(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
/** "octubre de 2026" */
export const mesLargo = (iso: string): string => fmt(iso, { month: "long", year: "numeric" });
/** "oct 26" */
export const mesCorto = (iso: string): string => fmt(iso, { month: "short", year: "2-digit" }).replace(".", "");

/* ---------- Sumas y filtros ---------- */

export const enRango = (ventas: Venta[], desde: string, hasta: string): Venta[] =>
  ventas.filter((v) => v.fecha >= desde && v.fecha <= hasta);

export const sumaTotal = (ventas: Venta[]): number => ventas.reduce((s, v) => s + v.total, 0);

export const variacion = (actual: number, previo: number): number | null => (previo === 0 ? null : ((actual - previo) / previo) * 100);

export const rangoDatos = (ventas: Venta[]): { min: string; max: string } => {
  let min = ventas[0].fecha;
  let max = ventas[0].fecha;
  for (const v of ventas) {
    if (v.fecha < min) min = v.fecha;
    if (v.fecha > max) max = v.fecha;
  }
  return { min, max };
};

/* ---------- Serie para la gráfica de barras ---------- */

export type Agrupacion = "día" | "semana" | "mes";

export interface PuntoBarra {
  clave: string;
  etiqueta: string;
  titulo: string;
  total: number;
  conteo: number;
  detalle: string[];
}

/** Hasta 92 días se ve día por día; más allá se agrupa para que la gráfica siga siendo legible */
export const elegirAgrupacion = (dias: number): Agrupacion => (dias <= 92 ? "día" : dias <= 400 ? "semana" : "mes");

const conteoServicios = (vs: Venta[]): string[] => {
  const m = new Map<string, number>();
  vs.forEach((v) => m.set(v.servicio, (m.get(v.servicio) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([s, n]) => `${s} · ${n}`);
};

export function serieBarras(ventas: Venta[], desde: string, hasta: string, agr?: Agrupacion): { agrupacion: Agrupacion; puntos: PuntoBarra[] } {
  const dias = diasEntre(desde, hasta) + 1;
  const agrupacion = agr ?? elegirAgrupacion(dias);

  interface Cubeta {
    clave: string;
    etiqueta: string;
    titulo: string;
    ventas: Venta[];
  }
  const cubetas: Cubeta[] = [];
  let indice: (fecha: string) => number;

  if (agrupacion === "día") {
    for (let i = 0; i < dias; i++) {
      const f = sumarDias(desde, i);
      cubetas.push({ clave: f, etiqueta: fechaCorta(f), titulo: mayuscula(fechaLarga(f)), ventas: [] });
    }
    indice = (f) => diasEntre(desde, f);
  } else if (agrupacion === "semana") {
    const n = Math.ceil(dias / 7);
    for (let i = 0; i < n; i++) {
      const a = sumarDias(desde, i * 7);
      const b = sumarDias(desde, Math.min(i * 7 + 6, dias - 1));
      cubetas.push({ clave: a, etiqueta: fechaCorta(a), titulo: `Del ${fechaCorta(a)} al ${fechaMedia(b)}`, ventas: [] });
    }
    indice = (f) => Math.floor(diasEntre(desde, f) / 7);
  } else {
    const mapa = new Map<string, number>();
    let [y, m] = desde.slice(0, 7).split("-").map(Number);
    const [yf, mf] = hasta.slice(0, 7).split("-").map(Number);
    while (y < yf || (y === yf && m <= mf)) {
      const clave = `${y}-${String(m).padStart(2, "0")}`;
      mapa.set(clave, cubetas.length);
      cubetas.push({ clave, etiqueta: mesCorto(`${clave}-01`), titulo: mayuscula(mesLargo(`${clave}-01`)), ventas: [] });
      m++;
      if (m > 12) {
        m = 1;
        y++;
      }
    }
    indice = (f) => mapa.get(f.slice(0, 7)) ?? -1;
  }

  for (const v of enRango(ventas, desde, hasta)) {
    const i = indice(v.fecha);
    if (i >= 0 && i < cubetas.length) cubetas[i].ventas.push(v);
  }

  const puntos = cubetas.map((c): PuntoBarra => {
    let detalle: string[];
    if (agrupacion === "día") {
      detalle = c.ventas.slice(0, 3).map((v) => `${v.servicio} · ${v.cliente}`);
      if (c.ventas.length > 3) detalle.push(`+${c.ventas.length - 3} más`);
    } else {
      detalle = conteoServicios(c.ventas);
    }
    return { clave: c.clave, etiqueta: c.etiqueta, titulo: c.titulo, total: sumaTotal(c.ventas), conteo: c.ventas.length, detalle };
  });
  return { agrupacion, puntos };
}

/* ---------- Agrupaciones por categoría ---------- */

export interface Fila {
  clave: string;
  ventas: number;
  unidades: number;
  total: number;
}

export function agrupar(ventas: Venta[], clave: (v: Venta) => string): Fila[] {
  const m = new Map<string, Fila>();
  for (const v of ventas) {
    const k = clave(v);
    const f = m.get(k) ?? { clave: k, ventas: 0, unidades: 0, total: 0 };
    f.ventas += 1;
    f.unidades += v.cantidad;
    f.total += v.total;
    m.set(k, f);
  }
  return [...m.values()].sort((a, b) => b.total - a.total);
}

export const unicos = (ventas: Venta[], clave: (v: Venta) => string): string[] => [...new Set(ventas.map(clave))].sort((a, b) => a.localeCompare(b, "es"));

/* ---------- Resumen mensual ---------- */

export interface MesResumen {
  mes: string; // AAAA-MM
  etiqueta: string;
  ventas: number;
  total: number;
  ticket: number;
  cambio: number | null; // % contra el mes anterior
}

export function resumenMensual(ventas: Venta[]): MesResumen[] {
  const { min, max } = rangoDatos(ventas);
  const { puntos } = serieBarras(ventas, min, max, "mes");
  return puntos.map((p, i) => ({
    mes: p.clave,
    etiqueta: p.titulo,
    ventas: p.conteo,
    total: p.total,
    ticket: p.conteo ? p.total / p.conteo : 0,
    cambio: i > 0 ? variacion(p.total, puntos[i - 1].total) : null,
  }));
}

/* ---------- Clientes y segmentos ---------- */

export type Segmento = "Nuevo" | "Recurrente" | "En riesgo" | "Inactivo";
export const SEGMENTOS: Segmento[] = ["Recurrente", "Nuevo", "En riesgo", "Inactivo"];

export interface ClienteAgg {
  nombre: string;
  ciudad: string;
  estado: string;
  compras: number;
  total: number;
  primera: string;
  ultima: string;
  diasSinComprar: number;
  servicios: string[];
  segmento: Segmento;
  historial: Venta[]; // más reciente primero
}

export const DIAS_RIESGO = 90;
export const DIAS_INACTIVO = 180;

/**
 * Agrupa las ventas por cliente. El segmento se calcula contra la fecha de referencia
 * (la última venta del archivo): más de 180 días sin comprar = Inactivo, más de 90 = En riesgo,
 * una sola compra = Nuevo y dos o más = Recurrente.
 */
export function clientesAgg(ventas: Venta[], fechaRef: string): ClienteAgg[] {
  const m = new Map<string, Venta[]>();
  for (const v of ventas) {
    const l = m.get(v.cliente) ?? [];
    l.push(v);
    m.set(v.cliente, l);
  }
  return [...m.entries()].map(([nombre, lista]): ClienteAgg => {
    const historial = [...lista].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
    const porCiudad = new Map<string, { n: number; estado: string }>();
    lista.forEach((v) => {
      const c = porCiudad.get(v.ciudad) ?? { n: 0, estado: v.estado };
      c.n += 1;
      porCiudad.set(v.ciudad, c);
    });
    const [ciudad, info] = [...porCiudad.entries()].sort((a, b) => b[1].n - a[1].n)[0];
    const ultima = historial[0].fecha;
    const primera = historial[historial.length - 1].fecha;
    const diasSinComprar = Math.max(0, diasEntre(ultima, fechaRef));
    const segmento: Segmento =
      diasSinComprar > DIAS_INACTIVO ? "Inactivo" : diasSinComprar > DIAS_RIESGO ? "En riesgo" : lista.length === 1 ? "Nuevo" : "Recurrente";
    return {
      nombre,
      ciudad,
      estado: info.estado,
      compras: lista.length,
      total: sumaTotal(lista),
      primera,
      ultima,
      diasSinComprar,
      servicios: unicos(lista, (v) => v.servicio),
      segmento,
      historial,
    };
  });
}

/** Clase de color (insignia) para cada segmento */
export const claseSegmento = (s: Segmento): string =>
  s === "Recurrente" ? "pagado" : s === "En riesgo" ? "pendiente" : s === "Inactivo" ? "vencido" : "prospecto";
