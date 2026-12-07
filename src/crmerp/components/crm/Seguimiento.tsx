import { useMemo } from "react";
import { useVentas } from "../../data/ventasStore";
import { claseSegmento, clientesAgg, fechaMedia, rangoDatos, SEGMENTOS, type Segmento } from "../../utils/analitica";
import { descargarCSV, formatoMXN } from "../../utils/formato";
import { useToast } from "../shared/Toast";

const REGLA: Record<Segmento, string> = {
  Recurrente: "2 o más compras y activos. Mantén la relación.",
  Nuevo: "Una sola compra reciente. Ofrece un segundo servicio.",
  "En riesgo": "Más de 90 días sin comprar. Llámales pronto.",
  Inactivo: "Más de 180 días sin comprar. Campaña de reactivación.",
};

export default function Seguimiento() {
  const ventas = useVentas();
  const notificar = useToast();
  const { max } = useMemo(() => rangoDatos(ventas), [ventas]);
  const todos = useMemo(() => clientesAgg(ventas, max), [ventas, max]);
  const orden: Segmento[] = ["En riesgo", "Inactivo", "Nuevo", "Recurrente"];

  return (
    <>
      <div className="erp-titulo-fila">
        <div className="erp-titulo">
          <h1>Seguimiento</h1>
          <p>A quién dar seguimiento hoy, según cuánto tiempo llevan sin comprar.</p>
        </div>
        <div className="erp-acciones">
          <button
            className="erp-btn"
            onClick={() => {
              descargarCSV("seguimiento-clientes.csv", [
                ["Cliente", "Ciudad", "Segmento", "Compras", "Total", "Última compra", "Días sin comprar"],
                ...todos.map((c) => [c.nombre, c.ciudad, c.segmento, c.compras, c.total, c.ultima, c.diasSinComprar]),
              ]);
              notificar("Seguimiento exportado a CSV");
            }}
          >
            Exportar CSV
          </button>
        </div>
      </div>
      <div className="crm-kanban">
        {orden.map((s) => {
          const lista = todos.filter((c) => c.segmento === s).sort((a, b) => b.total - a.total);
          return (
            <section key={s} className="crm-col" aria-labelledby={`k-${s}`}>
              <div className="crm-col-cab">
                <h2 id={`k-${s}`}>
                  <span className={"erp-badge " + claseSegmento(s)}>{s}</span> {lista.length}
                </h2>
                <span className="erp-nota">{REGLA[s]}</span>
              </div>
              <div className="crm-col-lista">
                {lista.slice(0, 8).map((c) => (
                  <article key={c.nombre} className="crm-tarjeta">
                    <strong>{c.nombre}</strong>
                    <span className="erp-nota">
                      {c.ciudad} · {c.compras} {c.compras === 1 ? "compra" : "compras"}
                    </span>
                    <span className="crm-tarjeta-valor">{formatoMXN(c.total)}</span>
                    <span className="erp-nota">
                      Última: {fechaMedia(c.ultima)} ({c.diasSinComprar} días)
                    </span>
                  </article>
                ))}
                {lista.length === 0 && <p className="crm-col-vacia">Nadie en este grupo.</p>}
                {lista.length > 8 && <p className="crm-col-vacia">+{lista.length - 8} más (exporta el CSV)</p>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
