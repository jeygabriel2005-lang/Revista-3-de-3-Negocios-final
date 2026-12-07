import { useMemo } from "react";
import { useVentas } from "../../data/ventasStore";
import { unicos } from "../../utils/analitica";
import { descargarCSV, formatoMXN } from "../../utils/formato";
import type { Venta } from "../../types/ventas";
import { useToast } from "../shared/Toast";

function matriz(ventas: Venta[], fila: (v: Venta) => string, col: (v: Venta) => string) {
  const filas = unicos(ventas, fila);
  const cols = unicos(ventas, col);
  const celdas = new Map<string, number>();
  ventas.forEach((v) => celdas.set(fila(v) + "|" + col(v), (celdas.get(fila(v) + "|" + col(v)) ?? 0) + v.total));
  return { filas, cols, valor: (f: string, c: string) => celdas.get(f + "|" + c) ?? 0 };
}

function Tabla({ id, titulo, m, etiqueta, onExport }: { id: string; titulo: string; m: ReturnType<typeof matriz>; etiqueta: string; onExport: () => void }) {
  return (
    <section className="erp-card" aria-labelledby={id}>
      <div className="erp-card-cab">
        <h2 id={id}>{titulo}</h2>
        <button className="erp-btn chico" onClick={onExport}>
          Exportar CSV
        </button>
      </div>
      <div className="erp-tabla-wrap">
        <table className="erp-tabla">
          <thead>
            <tr>
              <th>{etiqueta}</th>
              {m.cols.map((c) => (
                <th key={c} className="num">
                  {c}
                </th>
              ))}
              <th className="num">Total</th>
            </tr>
          </thead>
          <tbody>
            {m.filas.map((f) => (
              <tr key={f}>
                <td>
                  <strong>{f}</strong>
                </td>
                {m.cols.map((c) => (
                  <td key={c} className="num">
                    {m.valor(f, c) ? formatoMXN(m.valor(f, c)) : "—"}
                  </td>
                ))}
                <td className="num">
                  <strong>{formatoMXN(m.cols.reduce((s, c) => s + m.valor(f, c), 0))}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function Reportes() {
  const ventas = useVentas();
  const notificar = useToast();
  const a = useMemo(() => matriz(ventas, (v) => v.seccion, (v) => v.servicio), [ventas]);
  const b = useMemo(() => matriz(ventas, (v) => v.ciudad, (v) => v.servicio), [ventas]);
  const exportar = (nombre: string, m: ReturnType<typeof matriz>, et: string) => () => {
    descargarCSV(nombre, [[et, ...m.cols, "Total"], ...m.filas.map((f) => [f, ...m.cols.map((c) => m.valor(f, c)), m.cols.reduce((s, c) => s + m.valor(f, c), 0)])]);
    notificar("Reporte exportado a CSV");
  };
  return (
    <>
      <div className="erp-titulo-fila">
        <div className="erp-titulo">
          <h1>Reportes</h1>
          <p>Cruces de ingresos listos para imprimir o exportar.</p>
        </div>
        <div className="erp-acciones">
          <button className="erp-btn" onClick={() => window.print()}>
            Imprimir
          </button>
        </div>
      </div>
      <Tabla id="h-r1" titulo="Sección × servicio" m={a} etiqueta="Sección" onExport={exportar("reporte-seccion-servicio.csv", a, "Sección")} />
      <Tabla id="h-r2" titulo="Ciudad × servicio" m={b} etiqueta="Ciudad" onExport={exportar("reporte-ciudad-servicio.csv", b, "Ciudad")} />
    </>
  );
}
