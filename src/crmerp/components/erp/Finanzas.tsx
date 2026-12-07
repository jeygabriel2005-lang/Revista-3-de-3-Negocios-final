import { useMemo } from "react";
import { useVentas } from "../../data/ventasStore";
import { agrupar, resumenMensual, sumaTotal } from "../../utils/analitica";
import { formatoMXN, formatoPorcentaje } from "../../utils/formato";

export default function Finanzas() {
  const ventas = useVentas();
  const d = useMemo(() => ({ meses: resumenMensual(ventas), pagos: agrupar(ventas, (v) => v.metodoPago), total: sumaTotal(ventas) }), [ventas]);
  const maxP = Math.max(...d.pagos.map((p) => p.total), 1);

  return (
    <>
      <div className="erp-titulo">
        <h1>Finanzas</h1>
        <p>Ingresos mes a mes y forma en que te pagan.</p>
      </div>
      <section className="erp-card" aria-labelledby="h-meses">
        <h2 id="h-meses">Ingresos por mes</h2>
        <div className="erp-tabla-wrap">
          <table className="erp-tabla">
            <thead>
              <tr>
                <th>Mes</th>
                <th className="num">Ventas</th>
                <th className="num">Ingresos</th>
                <th className="num">Ticket</th>
                <th className="num">Vs. mes anterior</th>
              </tr>
            </thead>
            <tbody>
              {d.meses.map((m) => (
                <tr key={m.mes}>
                  <td>{m.etiqueta}</td>
                  <td className="num">{m.ventas}</td>
                  <td className="num">{formatoMXN(m.total)}</td>
                  <td className="num">{formatoMXN(m.ticket)}</td>
                  <td className={"num crm-delta " + (m.cambio === null ? "" : m.cambio >= 0 ? "pos" : "neg")}>{m.cambio === null ? "—" : formatoPorcentaje(m.cambio, true)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>
                  <strong>Total</strong>
                </td>
                <td className="num">
                  <strong>{formatoMXN(d.total)}</strong>
                </td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
      <section className="erp-card" aria-labelledby="h-pagos">
        <h2 id="h-pagos">Método de pago</h2>
        <div className="erp-barras">
          {d.pagos.map((p) => (
            <div key={p.clave} className="erp-barra-fila">
              <span className="erp-barra-etiqueta">{p.clave}</span>
              <div className="erp-barra-pista">
                <div className="erp-barra" style={{ width: `${(p.total / maxP) * 100}%` }} />
              </div>
              <span className="erp-barra-valor">
                {formatoMXN(p.total)} · {p.ventas}
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
