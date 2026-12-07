import type { ResultadoCSV, Venta } from "../types/ventas";

/** Columnas que debe traer el archivo, en este orden */
export const COLUMNAS = [
  "ID_Venta",
  "Fecha_Venta",
  "Nombre_Cliente",
  "Categoria_Seccion",
  "Estado",
  "Ciudad",
  "Servicio_Contratado",
  "Metodo_Pago",
  "Precio_Unitario",
  "Cantidad",
  "Total_Venta",
] as const;

/** Lee el texto CSV y lo convierte en una lista de filas (maneja comillas, comas y saltos de línea) */
function leerFilas(texto: string, sep: string): string[][] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = "";
  let comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else comillas = false;
      } else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === sep) {
      fila.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      fila.push(campo);
      filas.push(fila);
      fila = [];
      campo = "";
    } else campo += c;
  }
  if (campo !== "" || fila.length) {
    fila.push(campo);
    filas.push(fila);
  }
  return filas.filter((f) => f.some((x) => x.trim() !== ""));
}

/** DD/MM/AAAA o AAAA-MM-DD -> AAAA-MM-DD (o null si no es una fecha real) */
function aISO(texto: string): string | null {
  const t = texto.trim();
  let y: number, m: number, d: number;
  const a = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (a) [d, m, y] = [Number(a[1]), Number(a[2]), Number(a[3])];
  else if (b) [y, m, d] = [Number(b[1]), Number(b[2]), Number(b[3])];
  else return null;
  const f = new Date(Date.UTC(y, m - 1, d));
  if (f.getUTCFullYear() !== y || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

const aNumero = (t: string): number => Number(t.replace(/[$,\s]/g, ""));

/** Convierte el texto de un CSV de ventas en datos listos para usar. Lanza un Error con un mensaje claro si el archivo no sirve. */
export function parsearVentas(textoOriginal: string): ResultadoCSV {
  const texto = textoOriginal.replace(/^﻿/, "");
  const primera = texto.split(/\r?\n/, 1)[0] ?? "";
  const sep = (primera.match(/;/g)?.length ?? 0) > (primera.match(/,/g)?.length ?? 0) ? ";" : ",";
  const filas = leerFilas(texto, sep);
  if (filas.length < 2) throw new Error("El archivo está vacío o solo trae los encabezados.");

  const encabezado = filas[0].map((h) => h.trim().toLowerCase());
  const idx: Record<string, number> = {};
  const faltan: string[] = [];
  for (const col of COLUMNAS) {
    const i = encabezado.indexOf(col.toLowerCase());
    if (i < 0) faltan.push(col);
    idx[col] = i;
  }
  if (faltan.length) throw new Error(`Al archivo le faltan columnas: ${faltan.join(", ")}.`);

  const ventas: Venta[] = [];
  const vistos = new Set<string>();
  let ignoradas = 0;
  let duplicadas = 0;
  let inconsistentes = 0;
  let totalDeclarado: number | null = null;

  for (const f of filas.slice(1)) {
    const get = (c: (typeof COLUMNAS)[number]) => (f[idx[c]] ?? "").trim();
    const id = get("ID_Venta");
    const total = aNumero(get("Total_Venta"));
    const fecha = aISO(get("Fecha_Venta"));
    const cliente = get("Nombre_Cliente");
    const servicio = get("Servicio_Contratado");

    if (!id || !fecha || !cliente || !servicio || !Number.isFinite(total) || total <= 0) {
      ignoradas++;
      // Fila de control: sin ID pero con un total (suma de todo el archivo)
      if (!id && !cliente && Number.isFinite(total) && total > 0) totalDeclarado = total;
      continue;
    }
    if (vistos.has(id)) {
      duplicadas++;
      continue;
    }
    vistos.add(id);

    let cantidad = aNumero(get("Cantidad"));
    if (!Number.isFinite(cantidad) || cantidad <= 0) cantidad = 1;
    let precio = aNumero(get("Precio_Unitario"));
    if (!Number.isFinite(precio) || precio <= 0) precio = total / cantidad;
    if (Math.abs(precio * cantidad - total) > 0.01) inconsistentes++;

    ventas.push({
      id,
      fecha,
      cliente,
      seccion: get("Categoria_Seccion") || "Sin sección",
      estado: get("Estado") || "Sin estado",
      ciudad: get("Ciudad") || "Sin ciudad",
      servicio,
      metodoPago: get("Metodo_Pago") || "Sin dato",
      precio,
      cantidad,
      total,
    });
  }

  if (!ventas.length) throw new Error("No se encontró ninguna venta válida en el archivo.");
  ventas.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id));

  const avisos: string[] = [];
  if (duplicadas) avisos.push(`${duplicadas} filas con un ID repetido se ignoraron.`);
  if (inconsistentes) avisos.push(`${inconsistentes} filas donde precio × cantidad no coincide con el total (se usó el total del archivo).`);
  return { ventas, ignoradas: ignoradas + duplicadas, totalDeclarado, avisos };
}

const aDDMMAAAA = (iso: string): string => {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

/** Filas listas para descargar, con el mismo formato del archivo original */
export const ventasAFilas = (ventas: Venta[]): (string | number)[][] => [
  [...COLUMNAS],
  ...ventas.map((v) => [v.id, aDDMMAAAA(v.fecha), v.cliente, v.seccion, v.estado, v.ciudad, v.servicio, v.metodoPago, v.precio, v.cantidad, v.total]),
];
