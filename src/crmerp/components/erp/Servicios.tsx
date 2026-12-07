import { useMemo } from "react";
import { useVentas } from "../../data/ventasStore";
import { agrupar, sumaTotal } from "../../utils/analitica";
import { formatoMXN, formatoNumero } from "../../utils/formato";

export default function Servicios() {
  const ventas = useVentas();
  const d = useMemo(() => {
    const total = sumaTotal(ventas);
    const servicios = agrupar(ventas, (v) => v.servicio).map((s) => {
      const lista = ventas.filter((v) => v.servicio === s.clave);
      return { ...s, precio: lista.length ? lista[0].precio : 0, clientes: new Set(lista.map((v) => v.cliente)).size, pct: total ? (s.total / total) * 100 : 0 };
    });
    return { servicios, secciones: agrupar(ventas, (v) => v.seccion), total };
  }, [ventas]);

  return (
    <>
      <div className="erp-titulo">
        <h1>Servicios</h1>
        <p>Los espacios y servicios publicitarios que vendes, y cuánto aporta cada uno.</p>
      </div>
      <section className="erp-kpis" aria-label="Servicios">
        {d.servicios.map((s) => (
          <article key={s.clave} className="erp-card erp-kpi">
            <span className="erp-label">{s.clave}</span>
            <strong>{formatoMXN(s.total)}</strong>
            <span className="erp-nota">
              {formatoNumero(s.ventas)} ventas · {s.clientes} clientes · {s.pct.toFixed(0)} % del ingreso
            </span>
            <span className="erp-nota">Precio de referencia: {formatoMXN(s.precio)}</span>
          </article>
        ))}
      </section>
      <section className="erp-card" aria-labelledby="h-secs">
        <h2 id="h-secs">Secciones del portal</h2>
        <div className="erp-tabla-wrap">
          <table className="erp-tabla">
            <thead>
              <tr>
                <th>Sección</th>
                <th className="num">Ventas</th>
                <th className="num">Unidades</th>
                <th className="num">Ingresos</th>
              </tr>
            </thead>
            <tbody>
              {d.secciones.map((s) => (
                <tr key={s.clave}>
                  <td>
                    <strong>{s.clave}</strong>
                  </td>
                  <td className="num">{s.ventas}</td>
                  <td className="num">{s.unidades}</td>
                  <td className="num">{formatoMXN(s.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
