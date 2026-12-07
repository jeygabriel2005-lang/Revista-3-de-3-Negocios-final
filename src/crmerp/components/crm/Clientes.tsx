import { useEffect, useMemo, useState } from "react";
import { useVentas } from "../../data/ventasStore";
import { claseSegmento, clientesAgg, DIAS_INACTIVO, DIAS_RIESGO, fechaMedia, rangoDatos, SEGMENTOS, unicos, type ClienteAgg } from "../../utils/analitica";
import { formatoMXN } from "../../utils/formato";
import Paginacion from "../shared/Paginacion";

const POR_PAGINA = 15;
type Orden = "total" | "compras" | "reciente" | "nombre";

export default function Clientes() {
  const ventas = useVentas();
  const { max } = useMemo(() => rangoDatos(ventas), [ventas]);
  const todos = useMemo(() => clientesAgg(ventas, max), [ventas, max]);
  const [q, setQ] = useState("");
  const [seg, setSeg] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [servicio, setServicio] = useState("");
  const [orden, setOrden] = useState<Orden>("total");
  const [pagina, setPagina] = useState(1);
  const [abierto, setAbierto] = useState<ClienteAgg | null>(null);

  useEffect(() => {
    if (!abierto) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(null);
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [abierto]);

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    const r = todos.filter((c) => (!t || c.nombre.toLowerCase().includes(t)) && (!seg || c.segmento === seg) && (!ciudad || c.ciudad === ciudad) && (!servicio || c.servicios.includes(servicio)));
    const cmp: Record<Orden, (a: ClienteAgg, b: ClienteAgg) => number> = {
      total: (a, b) => b.total - a.total,
      compras: (a, b) => b.compras - a.compras,
      reciente: (a, b) => b.ultima.localeCompare(a.ultima),
      nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es"),
    };
    return r.sort(cmp[orden]);
  }, [todos, q, seg, ciudad, servicio, orden]);

  const pag = Math.min(pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)));
  const visibles = lista.slice((pag - 1) * POR_PAGINA, pag * POR_PAGINA);
  const cuenta = (s: string) => todos.filter((c) => c.segmento === s).length;
  const f = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    set(e.target.value);
    setPagina(1);
  };

  return (
    <>
      <div className="erp-titulo">
        <h1>Clientes</h1>
        <p>
          Quién te compra, cuánto y cuándo fue la última vez. Los segmentos se calculan contra la última venta del archivo ({fechaMedia(max)}).
        </p>
      </div>
      <section className="erp-kpis" aria-label="Segmentos">
        <article className="erp-card erp-kpi">
          <span className="erp-label">Clientes</span>
          <strong>{todos.length}</strong>
          <span className="erp-nota">Negocios distintos</span>
        </article>
        {SEGMENTOS.map((s) => (
          <article key={s} className="erp-card erp-kpi">
            <span className="erp-label">{s}</span>
            <strong>{cuenta(s)}</strong>
            <span className="erp-nota">
              {s === "Recurrente" ? "2 o más compras, activos" : s === "Nuevo" ? "1 sola compra, activos" : s === "En riesgo" ? `Más de ${DIAS_RIESGO} días sin comprar` : `Más de ${DIAS_INACTIVO} días sin comprar`}
            </span>
          </article>
        ))}
      </section>

      <section className="erp-card" aria-label="Lista de clientes">
        <div className="erp-filtros">
          <div className="erp-campo erp-busqueda">
            <label htmlFor="c-q">Buscar cliente</label>
            <input id="c-q" type="search" value={q} onChange={f(setQ)} placeholder="Nombre del negocio" />
          </div>
          <div className="erp-campo">
            <label htmlFor="c-s">Segmento</label>
            <select id="c-s" value={seg} onChange={f(setSeg)}>
              <option value="">Todos</option>
              {SEGMENTOS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="erp-campo">
            <label htmlFor="c-c">Ciudad</label>
            <select id="c-c" value={ciudad} onChange={f(setCiudad)}>
              <option value="">Todas</option>
              {unicos(ventas, (v) => v.ciudad).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="erp-campo">
            <label htmlFor="c-v">Servicio</label>
            <select id="c-v" value={servicio} onChange={f(setServicio)}>
              <option value="">Todos</option>
              {unicos(ventas, (v) => v.servicio).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="erp-campo">
            <label htmlFor="c-o">Ordenar por</label>
            <select id="c-o" value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
              <option value="total">Mayor gasto</option>
              <option value="compras">Más compras</option>
              <option value="reciente">Compra más reciente</option>
              <option value="nombre">Nombre (A-Z)</option>
            </select>
          </div>
        </div>
        <p className="erp-nota" aria-live="polite">
          {lista.length} clientes
        </p>
        <div className="erp-tabla-wrap">
          <table className="erp-tabla">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Ciudad</th>
                <th>Segmento</th>
                <th className="num">Compras</th>
                <th className="num">Total</th>
                <th>Última compra</th>
                <th>
                  <span className="erp-sr">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((c) => (
                <tr key={c.nombre}>
                  <td>
                    <strong>{c.nombre}</strong>
                  </td>
                  <td>{c.ciudad}</td>
                  <td>
                    <span className={"erp-badge " + claseSegmento(c.segmento)}>{c.segmento}</span>
                  </td>
                  <td className="num">{c.compras}</td>
                  <td className="num">{formatoMXN(c.total)}</td>
                  <td className="nw">{fechaMedia(c.ultima)}</td>
                  <td>
                    <button className="erp-btn chico" onClick={() => setAbierto(c)} aria-label={`Ver historial de ${c.nombre}`}>
                      Historial
                    </button>
                  </td>
                </tr>
              ))}
              {visibles.length === 0 && (
                <tr>
                  <td colSpan={7} className="erp-vacio">
                    No hay clientes con esos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginacion total={lista.length} porPagina={POR_PAGINA} pagina={pag} onCambiar={setPagina} />
      </section>

      {abierto && (
        <div className="erp-modal-fondo" onClick={() => setAbierto(null)}>
          <div className="erp-modal" role="dialog" aria-modal="true" aria-labelledby="m-t" onClick={(e) => e.stopPropagation()}>
            <h2 id="m-t">{abierto.nombre}</h2>
            <p>
              {abierto.ciudad}, {abierto.estado} · {abierto.compras} compras · {formatoMXN(abierto.total)} · cliente desde {fechaMedia(abierto.primera)}
            </p>
            <div className="erp-tabla-wrap" style={{ maxHeight: 300, overflow: "auto" }}>
              <table className="erp-tabla">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Servicio</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {abierto.historial.map((v) => (
                    <tr key={v.id}>
                      <td className="nw">{fechaMedia(v.fecha)}</td>
                      <td>{v.servicio}</td>
                      <td className="num">{formatoMXN(v.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="erp-acciones">
              <button className="erp-btn primario" autoFocus onClick={() => setAbierto(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
