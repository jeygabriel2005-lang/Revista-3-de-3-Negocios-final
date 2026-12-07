import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useVentas } from "../../data/ventasStore";
import { agrupar, rangoDatos, serieBarras, sumaTotal, fechaMedia } from "../../utils/analitica";
import { formatoMXN, formatoNumero } from "../../utils/formato";
import GraficaBarras from "../shared/GraficaBarras";

export default function Dashboard() {
  const ventas = useVentas();
  const d = useMemo(() => {
    const { min, max } = rangoDatos(ventas);
    const total = sumaTotal(ventas);
    return {
      min,
      max,
      total,
      clientes: new Set(ventas.map((v) => v.cliente)).size,
      serie: serieBarras(ventas, min, max, "mes"),
      servicios: agrupar(ventas, (v) => v.servicio),
      secciones: agrupar(ventas, (v) => v.seccion),
    };
  }, [ventas]);
  const maxS = Math.max(...d.servicios.map((s) => s.total), 1);
  const maxC = Math.max(...d.secciones.map((s) => s.total), 1);

  const kpis = [
    { e: "Ingresos totales", v: formatoMXN(d.total), n: `${fechaMedia(d.min)} – ${fechaMedia(d.max)}` },
    { e: "Ventas registradas", v: formatoNumero(ventas.length), n: `${formatoNumero(ventas.reduce((s, v) => s + v.cantidad, 0))} unidades` },
    { e: "Clientes únicos", v: formatoNumero(d.clientes), n: "Negocios que han comprado" },
    { e: "Ticket promedio", v: formatoMXN(d.total / ventas.length), n: "Ingreso por venta" },
  ];

  return (
    <>
      <div className="erp-titulo">
        <h1>Dashboard</h1>
        <p>Resumen de las ventas de servicios publicitarios del portal.</p>
      </div>
      <section className="erp-kpis" aria-label="Indicadores clave">
        {kpis.map((k) => (
          <article key={k.e} className="erp-card erp-kpi">
            <span className="erp-label">{k.e}</span>
            <strong>{k.v}</strong>
            <span className="erp-nota">{k.n}</span>
          </article>
        ))}
      </section>
      <section className="erp-card" aria-labelledby="h-mes">
        <GraficaBarras titulo="Ingresos por mes" idTitulo="h-mes" puntos={d.serie.puntos} unidad="mes" />
        <p className="erp-nota" style={{ marginTop: 8 }}>
          ¿Quieres ver un rango de días específico y el mapa? Entra al <Link to="/crm/resumen" className="erp-enlace">CRM</Link>.
        </p>
      </section>
      <div className="erp-dos-col">
        <section className="erp-card" aria-labelledby="h-serv">
          <h2 id="h-serv">Ingresos por servicio</h2>
          <div className="erp-barras">
            {d.servicios.map((s) => (
              <div key={s.clave} className="erp-barra-fila">
                <span className="erp-barra-etiqueta">{s.clave}</span>
                <div className="erp-barra-pista">
                  <div className="erp-barra" style={{ width: `${(s.total / maxS) * 100}%` }} />
                </div>
                <span className="erp-barra-valor">{formatoMXN(s.total)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="erp-card" aria-labelledby="h-sec">
          <h2 id="h-sec">Ingresos por sección</h2>
          <div className="erp-barras">
            {d.secciones.map((s) => (
              <div key={s.clave} className="erp-barra-fila">
                <span className="erp-barra-etiqueta">{s.clave}</span>
                <div className="erp-barra-pista">
                  <div className="erp-barra" style={{ width: `${(s.total / maxC) * 100}%` }} />
                </div>
                <span className="erp-barra-valor">{formatoMXN(s.total)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
