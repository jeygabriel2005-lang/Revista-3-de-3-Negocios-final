/** Una venta del portal (una fila del CSV) */
export interface Venta {
  id: string;
  fecha: string; // AAAA-MM-DD
  cliente: string;
  seccion: string;
  estado: string;
  ciudad: string;
  servicio: string;
  metodoPago: string;
  precio: number;
  cantidad: number;
  total: number;
}

export interface ResultadoCSV {
  ventas: Venta[];
  /** filas que no son ventas válidas (por ejemplo la fila de totales) */
  ignoradas: number;
  /** total que trae el propio archivo en su fila de control, si existe */
  totalDeclarado: number | null;
  avisos: string[];
}
