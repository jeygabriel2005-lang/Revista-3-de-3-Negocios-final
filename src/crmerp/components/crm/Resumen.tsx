import { useMemo, useState } from "react";
import { useVentas } from "../../data/ventasStore";
import { agrupar, diasEntre, enRango, fechaMedia, rangoDatos, serieBarras, sumaTotal, sumarDias, variacion } from "../../utils/analitica";
import { descargarCSV, formatoMXN, formatoPorcentaje } from "../../utils/formato";
import { ventasAFilas } from "../../utils/csv";
import GraficaBarras from "../shared/GraficaBarras";
import MapaCiudades from "../shared/MapaCiudades";
import Paginacion from "../shared/Paginacion";
import { useToast } from "../shared/Toast";

export default function Resumen() {
  const ventas = useVentas();
  const notificar = useToast();
  const { min, max } = useMemo(() => rangoDatos(ventas), [ventas]);
  const [desde, setDesde] = useState(() => (sumarDias(max, -29) < min ? min : sumarDias(max, -29)));
  const [hasta, setHasta] = useState(max);
  const [pagina, setPagina] = useState(1);

  // si se cargó otro CSV, las fechas elegidas se ajustan a su rango
  const fuera = desde < min || hasta > max;
  const dd0 = fuera ? (sumarDias(max, -29) < min ? min : sumarDias(max, -29)) : desde;
  const hh0 = fuera ? max : hasta;
  const invertido = dd0 > hh0;
  const [d, h] = invertido ? [hh0, dd0] : [dd0, hh0];

  const c = useMemo(() => {
    const dias = diasEntre(d, h) + 1;
    const lista = enRango(ventas, d, h);
    const total = sumaTotal(lista);
    const pH = sumarDias(d, -1);
    const pD = sumarDias(pH, -(dias - 1));
    const hayPrevio = pD >= min;
    const totalPrevio = hayPrevio ? sumaTotal(enRango(ventas, pD, pH)) : 0;
    const servicios = agrupar(lista, (v) => v.servicio);
    return {
      dias,
      lista: [...lista].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id)),
      total,
      clientes: new Set(lista.map((v) => v.cliente)).size,
      servicios,
      secciones: agrupar(lista, (v) => v.seccion),
      ciudades: agrupar(lista, (v) => v.ciudad).map((f) => ({ ciudad: f.clave, ventas: f.ventas, total: f.total })),
      cambio: hayPrevio ? variacion(total, totalPrevio) : null,
      totalPrevio,
      serie: serieBarras(ventas, d, h),
    };
  }, [ventas, d, h, min]);

  const pagN = Math.min(pagina, Math.max(1, Math.ceil(c.lista.length / 10)));
  const visibles = c.lista.slice((pagN - 1) * 10, pagN * 10);
  const lider = c.servicios[0];
  const cambia = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      set(e.target.value);
      setPagina(1);
    }
  };
  const atajo = (dias: number) => {
    const ini = sumarDias(max, -(dias - 1));
    setDesde(ini < min ? min : ini);
    setHasta(max);
    setPagina(1);
  };

  const kpis = [
    { e: "Ingresos del periodo", v: formatoMXN(c.total), n: `${c.dias} ${c.dias === 1 ? "día" : "días"} seleccionados` },
    { e: "Ventas realizadas", v: String(c.lista.length), n: `${(c.lista.length / c.dias).toFixed(1)} por día en promedio` },
    { e: "Ticket promedio", v: formatoMXN(c.lista.length ? c.total / c.lista.length : 0), n: "Ingreso por venta" },
    { e: "Clientes activos", v: String(c.clientes), n: "Compraron en el periodo" },
    { e: "Servicio líder", v: lider ? lider.clave : "—", n: lider ? `${formatoMXN(lider.total)} · ${lider.ventas} ventas` : "Sin ventas" },
    {
      e: "Vs. periodo anterior",
      v: c.cambio === null ? "—" : formatoPorcentaje(c.cambio, true),
      clase: c.cambio === null ? "" : c.cambio >= 0 ? "pos" : "neg",
      n: c.cambio === null ? "Sin datos del periodo anterior" : `Antes: ${formatoMXN(c.totalPrevio)}`,
    },
  ];
  const maxS = Math.max(...c.servicios.map((s) => s.total), 1);
  const maxC = Math.max(...c.secciones.map((s) => s.total), 1);
  const activo = (dias: number) => h === max && d === (sumarDias(max, -(dias - 1)) < min ? min : sumarDias(max, -(dias - 1)));

  return (
    <>
      <div className="erp-titulo">
        <h1>Resumen de ventas</h1>
        <p>Elige de qué día a qué día quieres ver lo que se vendió.</p>
      </div>

      <section className="erp-card" aria-label="Selector de periodo">
        <div className="crm-rango">
          <div className="erp-campo">
            <label htmlFor="r-d">Desde</label>
            <input id="r-d" type="date" min={min} max={max} value={dd0} onChange={cambia(setDesde)} aria-invalid={invertido} />
          </div>
          <div className="erp-campo">
            <label htmlFor="r-h">Hasta</label>
            <input id="r-h" type="date" min={min} max={max} value={hh0} onChange={cambia(setHasta)} aria-invalid={invertido} />
          </div>
          <div className="erp-chips" role="group" aria-label="Periodos rápidos">
            {[7, 30, 90, diasEntre(min, max) + 1].map((n, i) => (
              <button key={n} className={"erp-chip" + (activo(n) ? " activo" : "")} aria-pressed={activo(n)} onClick={() => atajo(n)}>
                {i === 3 ? "Todo el periodo" : `Últimos ${n} días`}
              </button>
            ))}
          </div>
        </div>
        {invertido && (
          <p className="erp-error" role="alert" style={{ marginTop: 10 }}>
            La fecha inicial es posterior a la final. Mostramos el periodo con las fechas ordenadas.
          </p>
        )}
        <p className="erp-nota" style={{ marginTop: 10 }}>
          Mostrando del <strong>{fechaMedia(d)}</strong> al <strong>{fechaMedia(h)}</strong>. Datos disponibles del {fechaMedia(min)} al {fechaMedia(max)}.
        </p>
      </section>

      <section className="erp-kpis seis" aria-label="Indicadores clave">
        {kpis.map((k) => (
          <article key={k.e} className="erp-card erp-kpi">
            <span className="erp-label">{k.e}</span>
            <strong className={k.clase ? `crm-delta ${k.clase}` : ""}>{k.v}</strong>
            <span className="erp-nota">{k.n}</span>
          </article>
        ))}
      </section>

      <section className="erp-card" aria-labelledby="h-barras">
        {c.lista.length === 0 ? (
          <>
            <h2 id="h-barras">Ingresos</h2>
            <p className="erp-vacio">No hay ventas en este periodo. Amplía las fechas.</p>
          </>
        ) : (
          <GraficaBarras titulo={`Ingresos por ${c.serie.agrupacion}`} idTitulo="h-barras" puntos={c.serie.puntos} unidad={c.serie.agrupacion} />
        )}
      </section>

      <section className="erp-card" aria-labelledby="h-mapa">
        <h2 id="h-mapa">Ventas por ciudad</h2>
        <MapaCiudades datos={c.ciudades} />
      </section>

      <div className="erp-dos-col">
        <section className="erp-card" aria-labelledby="h-serv">
          <h2 id="h-serv">Ingresos por servicio</h2>
          <div className="erp-barras">
            {c.servicios.map((s) => (
              <div key={s.clave} className="erp-barra-fila">
                <span className="erp-barra-etiqueta">{s.clave}</span>
                <div className="erp-barra-pista">
                  <div className="erp-barra" style={{ width: `${(s.total / maxS) * 100}%` }} />
                </div>
                <span className="erp-barra-valor">{formatoMXN(s.total)}</span>
              </div>
            ))}
            {c.servicios.length === 0 && <p className="erp-vacio">Sin ventas.</p>}
          </div>
        </section>
        <section className="erp-card" aria-labelledby="h-sec">
          <h2 id="h-sec">Ingresos por sección</h2>
          <div className="erp-barras">
            {c.secciones.map((s) => (
              <div key={s.clave} className="erp-barra-fila">
                <span className="erp-barra-etiqueta">{s.clave}</span>
                <div className="erp-barra-pista">
                  <div className="erp-barra" style={{ width: `${(s.total / maxC) * 100}%` }} />
                </div>
                <span className="erp-barra-valor">{formatoMXN(s.total)}</span>
              </div>
            ))}
            {c.secciones.length === 0 && <p className="erp-vacio">Sin ventas.</p>}
          </div>
        </section>
      </div>

      <section className="erp-card" aria-labelledby="h-ventas">
        <div className="erp-card-cab">
          <h2 id="h-ventas">Ventas del periodo ({c.lista.length})</h2>
          <button
            className="erp-btn chico"
            disabled={c.lista.length === 0}
            onClick={() => {
              descargarCSV(`ventas-${d}_a_${h}.csv`, ventasAFilas(c.lista));
              notificar("Ventas del periodo exportadas a CSV");
            }}
          >
            Exportar CSV
          </button>
        </div>
        <div className="erp-tabla-wrap">
          <table className="erp-tabla">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Ciudad</th>
                <th>Servicio</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((v) => (
                <tr key={v.id}>
                  <td className="nw">{fechaMedia(v.fecha)}</td>
                  <td>
                    <strong>{v.cliente}</strong>
                  </td>
                  <td>{v.ciudad}</td>
                  <td>{v.servicio}</td>
                  <td className="num">{formatoMXN(v.total)}</td>
                </tr>
              ))}
              {visibles.length === 0 && (
                <tr>
                  <td colSpan={5} className="erp-vacio">
                    No hay ventas en este periodo.
                  </td>
                </tr>
              )}
            </tbody>
            {c.lista.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan={4}>
                    <strong>Total del periodo</strong>
                  </td>
                  <td className="num">
                    <strong>{formatoMXN(c.total)}</strong>
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        <Paginacion total={c.lista.length} porPagina={10} pagina={pagN} onCambiar={setPagina} />
      </section>
    </>
  );
}
