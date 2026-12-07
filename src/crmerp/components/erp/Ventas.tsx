import { useMemo, useState } from "react";
import { useVentas } from "../../data/ventasStore";
import { fechaMedia, rangoDatos, sumaTotal, unicos } from "../../utils/analitica";
import { descargarCSV, formatoMXN } from "../../utils/formato";
import { ventasAFilas } from "../../utils/csv";
import Paginacion from "../shared/Paginacion";
import { useToast } from "../shared/Toast";

const POR_PAGINA = 20;

export default function Ventas() {
  const ventas = useVentas();
  const notificar = useToast();
  const { min, max } = useMemo(() => rangoDatos(ventas), [ventas]);
  const [q, setQ] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [servicio, setServicio] = useState("");
  const [seccion, setSeccion] = useState("");
  const [metodo, setMetodo] = useState("");
  const [pagina, setPagina] = useState(1);

  const filtradas = useMemo(() => {
    const t = q.trim().toLowerCase();
    return ventas
      .filter(
        (v) =>
          (!t || v.cliente.toLowerCase().includes(t) || v.id.toLowerCase().includes(t)) &&
          (!desde || v.fecha >= desde) &&
          (!hasta || v.fecha <= hasta) &&
          (!servicio || v.servicio === servicio) &&
          (!seccion || v.seccion === seccion) &&
          (!metodo || v.metodoPago === metodo),
      )
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
  }, [ventas, q, desde, hasta, servicio, seccion, metodo]);

  const pag = Math.min(pagina, Math.max(1, Math.ceil(filtradas.length / POR_PAGINA)));
  const visibles = filtradas.slice((pag - 1) * POR_PAGINA, pag * POR_PAGINA);
  const invertido = !!desde && !!hasta && desde > hasta;
  const cambia = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    set(e.target.value);
    setPagina(1);
  };
  const limpiar = () => {
    setQ("");
    setDesde("");
    setHasta("");
    setServicio("");
    setSeccion("");
    setMetodo("");
    setPagina(1);
  };

  const sel = (id: string, etiqueta: string, valor: string, set: (v: string) => void, opciones: string[]) => (
    <div className="erp-campo">
      <label htmlFor={id}>{etiqueta}</label>
      <select id={id} value={valor} onChange={cambia(set)}>
        <option value="">Todos</option>
        {opciones.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );

  return (
    <>
      <div className="erp-titulo-fila">
        <div className="erp-titulo">
          <h1>Ventas</h1>
          <p>Todas las ventas registradas. Filtra y exporta lo que necesites.</p>
        </div>
        <div className="erp-acciones">
          <button
            className="erp-btn"
            disabled={filtradas.length === 0}
            onClick={() => {
              descargarCSV("ventas-filtradas.csv", ventasAFilas(filtradas));
              notificar(`${filtradas.length} ventas exportadas a CSV`);
            }}
          >
            Exportar CSV
          </button>
        </div>
      </div>

      <section className="erp-card" aria-label="Filtros y tabla de ventas">
        <div className="erp-filtros">
          <div className="erp-campo erp-busqueda">
            <label htmlFor="v-q">Buscar cliente o folio</label>
            <input id="v-q" type="search" value={q} onChange={cambia(setQ)} placeholder="Ej. Boutique o VTA-10002" />
          </div>
          <div className="erp-campo">
            <label htmlFor="v-d">Desde</label>
            <input id="v-d" type="date" min={min} max={max} value={desde} onChange={cambia(setDesde)} aria-invalid={invertido} />
          </div>
          <div className="erp-campo">
            <label htmlFor="v-h">Hasta</label>
            <input id="v-h" type="date" min={min} max={max} value={hasta} onChange={cambia(setHasta)} aria-invalid={invertido} />
          </div>
          {sel("v-s", "Servicio", servicio, setServicio, unicos(ventas, (v) => v.servicio))}
          {sel("v-c", "Sección", seccion, setSeccion, unicos(ventas, (v) => v.seccion))}
          {sel("v-m", "Método de pago", metodo, setMetodo, unicos(ventas, (v) => v.metodoPago))}
          <button className="erp-btn chico" onClick={limpiar}>
            Limpiar filtros
          </button>
        </div>
        {invertido && (
          <p className="erp-error" role="alert">
            La fecha inicial es posterior a la final: no hay resultados.
          </p>
        )}
        <p className="erp-nota" aria-live="polite">
          {filtradas.length} ventas · {formatoMXN(sumaTotal(filtradas))}
        </p>
        <div className="erp-tabla-wrap">
          <table className="erp-tabla">
            <thead>
              <tr>
                <th>Folio</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Sección</th>
                <th>Ciudad</th>
                <th>Servicio</th>
                <th>Pago</th>
                <th className="num">Cant.</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((v) => (
                <tr key={v.id}>
                  <td className="nw">{v.id}</td>
                  <td className="nw">{fechaMedia(v.fecha)}</td>
                  <td>
                    <strong>{v.cliente}</strong>
                  </td>
                  <td>{v.seccion}</td>
                  <td>{v.ciudad}</td>
                  <td>{v.servicio}</td>
                  <td>{v.metodoPago}</td>
                  <td className="num">{v.cantidad}</td>
                  <td className="num">{formatoMXN(v.total)}</td>
                </tr>
              ))}
              {visibles.length === 0 && (
                <tr>
                  <td colSpan={9} className="erp-vacio">
                    No hay ventas con esos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginacion total={filtradas.length} porPagina={POR_PAGINA} pagina={pag} onCambiar={setPagina} />
      </section>
    </>
  );
}
