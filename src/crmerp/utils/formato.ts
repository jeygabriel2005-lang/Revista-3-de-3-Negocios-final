export const formatoMXN = (n: number): string =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);

export const formatoCompacto = (n: number): string =>
  new Intl.NumberFormat("es-MX", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export const formatoNumero = (n: number): string => new Intl.NumberFormat("es-MX").format(n);

export const formatoPorcentaje = (n: number, conSigno = false): string => {
  const signo = conSigno ? (n >= 0 ? "+" : "−") : n < 0 ? "−" : "";
  return `${signo}${Math.abs(n).toFixed(1)} %`;
};

/** Descarga un CSV desde el navegador (compatible con Excel, con BOM UTF-8) */
export const descargarCSV = (nombre: string, filas: (string | number)[][]): void => {
  const escapar = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const contenido = filas.map((f) => f.map(escapar).join(",")).join("\n");
  const blob = new Blob(["﻿" + contenido], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
};
