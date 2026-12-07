import { useState } from "react";
import { formatoCompacto, formatoMXN } from "../../utils/formato";
import type { PuntoBarra } from "../../utils/analitica";
import "./graficas.css";

const W = 900;
const H = 320;
const M = { t: 16, r: 16, b: 44, l: 64 };
const IW = W - M.l - M.r;
const IH = H - M.t - M.b;

/** Máximo "redondo" para el eje Y (4 intervalos limpios) */
const maximoLimpio = (v: number): number => {
  if (v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  return ([1, 2, 4, 6, 8, 10].find((p) => f <= p) ?? 10) * exp;
};

/** Barra con las esquinas superiores redondeadas y la base pegada al eje */
const rutaBarra = (x: number, y: number, w: number, h: number, r: number): string => {
  const radio = Math.max(0, Math.min(r, w / 2, h));
  return `M${x},${y + h}V${y + radio}Q${x},${y} ${x + radio},${y}H${x + w - radio}Q${x + w},${y} ${x + w},${y + radio}V${y + h}Z`;
};

interface Props {
  titulo: string;
  idTitulo: string;
  puntos: PuntoBarra[];
  /** "día", "semana" o "mes": solo se usa para los textos */
  unidad: string;
}

export default function GraficaBarras({ titulo, idTitulo, puntos, unidad }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const [verTabla, setVerTabla] = useState(false);

  const max = maximoLimpio(Math.max(...puntos.map((d) => d.total), 0));
  const ticks = [0, 1, 2, 3, 4].map((i) => (max * i) / 4);
  const banda = IW / Math.max(puntos.length, 1);
  const anchoBarra = Math.max(2, Math.min(banda * 0.66, 26));
  const paso = Math.ceil(puntos.length / 8);
  const y = (v: number) => M.t + IH - (v / max) * IH;

  const activo = hover !== null ? puntos[hover] : null;
  const centro = hover !== null ? M.l + hover * banda + banda / 2 : 0;
  const izquierda = Math.min(Math.max((centro / W) * 100, 14), 86);
  const totalPeriodo = puntos.reduce((s, d) => s + d.total, 0);

  return (
    <div>
      <div className="erp-card-cab">
        <h2 id={idTitulo}>{titulo}</h2>
        <button className="erp-btn chico" onClick={() => setVerTabla((v) => !v)} aria-pressed={verTabla}>
          {verTabla ? "Ver gráfica" : "Ver como tabla"}
        </button>
      </div>

      {verTabla ? (
        <div className="graf-tabla-scroll" tabIndex={0} aria-label={`Tabla de ingresos por ${unidad}`}>
          <table className="erp-tabla graf-chica">
            <thead>
              <tr>
                <th>Periodo</th>
                <th className="num">Ventas</th>
                <th className="num">Ingresos</th>
              </tr>
            </thead>
            <tbody>
              {puntos.map((d) => (
                <tr key={d.clave}>
                  <td>{d.titulo}</td>
                  <td className="num">{d.conteo}</td>
                  <td className="num">{formatoMXN(d.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="graf-scroll">
          <div className="graf" onMouseLeave={() => setHover(null)}>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`Gráfica de barras de ingresos por ${unidad}, de ${puntos[0].titulo} a ${puntos[puntos.length - 1].titulo}. Total: ${formatoMXN(
                totalPeriodo,
              )}. Pasa el cursor sobre una barra para ver el detalle.`}
            >
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} className={t === 0 ? "graf-eje" : "graf-rejilla"} />
                  <text x={M.l - 10} y={y(t) + 4} textAnchor="end" className="graf-txt">
                    ${formatoCompacto(t)}
                  </text>
                </g>
              ))}

              {hover !== null && (
                <>
                  <rect x={M.l + hover * banda} y={M.t} width={banda} height={IH} className="graf-franja" />
                  <line x1={centro} x2={centro} y1={M.t} y2={M.t + IH} className="graf-guia" />
                </>
              )}

              {puntos.map((d, i) => {
                const h = (d.total / max) * IH;
                if (h <= 0) return null;
                const x = M.l + i * banda + (banda - anchoBarra) / 2;
                return <path key={d.clave} d={rutaBarra(x, y(d.total), anchoBarra, h, 4)} className={"graf-barra" + (hover === i ? " activa" : "")} />;
              })}

              {puntos.map((d, i) =>
                i % paso === 0 ? (
                  <text key={d.clave} x={M.l + i * banda + banda / 2} y={H - 16} textAnchor="middle" className="graf-txt">
                    {d.etiqueta}
                  </text>
                ) : null,
              )}

              {/* zonas sensibles al cursor: una por periodo, más anchas que la barra */}
              {puntos.map((d, i) => (
                <rect
                  key={d.clave}
                  x={M.l + i * banda}
                  y={M.t}
                  width={banda}
                  height={IH}
                  fill="transparent"
                  onMouseEnter={() => setHover(i)}
                  onMouseMove={() => hover !== i && setHover(i)}
                  onClick={() => setHover(i)}
                />
              ))}
            </svg>

            {activo && (
              <div className="graf-tooltip" style={{ left: `${izquierda}%`, top: 8 }} role="status">
                <strong>{activo.titulo}</strong>
                <span className="graf-tt-fila">
                  {activo.conteo} {activo.conteo === 1 ? "venta" : "ventas"}
                </span>
                <span className="graf-tt-monto">{formatoMXN(activo.total)}</span>
                {activo.detalle.length > 0 && (
                  <ul>
                    {activo.detalle.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
