import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ciudades } from "../../data/ciudades";
import { formatoMXN } from "../../utils/formato";
import "./graficas.css";

export interface DatoCiudad {
  ciudad: string;
  ventas: number;
  total: number;
}

const COLOR = "#8a6a1f";
const COLOR_ACTIVO = "#5c4510";
const COLOR_VACIO = "#b9b2a3";

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

const radio = (n: number, max: number): number => (n === 0 ? 6 : 9 + 22 * Math.sqrt(n / Math.max(max, 1)));

export default function MapaCiudades({ datos }: { datos: DatoCiudad[] }) {
  const contRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<L.Map | null>(null);
  const capaRef = useRef<L.LayerGroup | null>(null);
  const marcadores = useRef<Map<string, L.CircleMarker>>(new Map());
  const [vista, setVista] = useState<"region" | "pais">("region");
  const [hover, setHover] = useState<string | null>(null);

  const filas = useMemo(() => {
    const m = new Map(datos.map((d) => [d.ciudad, d]));
    return ciudades
      .map((c) => ({ ...c, ventas: m.get(c.ciudad)?.ventas ?? 0, total: m.get(c.ciudad)?.total ?? 0 }))
      .sort((a, b) => b.ventas - a.ventas || b.total - a.total);
  }, [datos]);

  const conocidas = new Set(ciudades.map((c) => c.ciudad));
  const sinUbicar = datos.filter((d) => !conocidas.has(d.ciudad)).reduce((s, d) => s + d.ventas, 0);
  const totalVentas = filas.reduce((s, f) => s + f.ventas, 0) + sinUbicar;
  const max = Math.max(...filas.map((f) => f.ventas), 1);

  // 1) crear el mapa una sola vez
  useEffect(() => {
    if (!contRef.current) return;
    const mapa = L.map(contRef.current, { scrollWheelZoom: false, zoomControl: true }).setView([20.9, -97.5], 9);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa);
    capaRef.current = L.layerGroup().addTo(mapa);
    mapaRef.current = mapa;
    return () => {
      mapa.remove();
      mapaRef.current = null;
      capaRef.current = null;
      marcadores.current.clear();
    };
  }, []);

  // 2) dibujar los círculos cada vez que cambian los datos o la vista
  useEffect(() => {
    const mapa = mapaRef.current;
    const capa = capaRef.current;
    if (!mapa || !capa) return;
    capa.clearLayers();
    marcadores.current.clear();

    for (const f of filas) {
      const pct = totalVentas ? ((f.ventas / totalVentas) * 100).toFixed(0) : "0";
      const m = L.circleMarker([f.lat, f.lng], {
        radius: radio(f.ventas, max),
        color: "#ffffff",
        weight: 2,
        fillColor: f.ventas === 0 ? COLOR_VACIO : COLOR,
        fillOpacity: 0.8,
      }).bindTooltip(
        `<strong>${esc(f.ciudad)}</strong><span>${esc(f.estado)}</span><span>${f.ventas} ${f.ventas === 1 ? "venta" : "ventas"} · ${pct} % del total</span><b>${formatoMXN(f.total)}</b>`,
        { direction: "top", offset: [0, -4], className: "graf-leaflet-tt" },
      );
      m.on("mouseover", () => setHover(f.ciudad));
      m.on("mouseout", () => setHover(null));
      m.addTo(capa);
      marcadores.current.set(f.ciudad, m);
    }

    const puntos = ciudades.filter((c) => vista === "pais" || c.region === "norte-veracruz").map((c) => L.latLng(c.lat, c.lng));
    mapa.fitBounds(L.latLngBounds(puntos).pad(vista === "pais" ? 0.1 : 0.25), { maxZoom: 10, animate: false });
  }, [filas, vista, max, totalVentas]);

  // 3) resaltar el círculo de la ciudad señalada (en el mapa o en la lista)
  useEffect(() => {
    for (const f of filas) {
      const m = marcadores.current.get(f.ciudad);
      if (!m) continue;
      const activo = hover === f.ciudad;
      m.setStyle({ fillColor: activo ? COLOR_ACTIVO : f.ventas === 0 ? COLOR_VACIO : COLOR, fillOpacity: activo ? 1 : 0.8, weight: activo ? 3 : 2 });
    }
  }, [hover, filas]);

  return (
    <div className="graf-mapa-grid">
      <div>
        <div className="erp-chips" role="group" aria-label="Zona del mapa">
          <button className={"erp-chip" + (vista === "region" ? " activo" : "")} aria-pressed={vista === "region"} onClick={() => setVista("region")}>
            Región norte de Veracruz
          </button>
          <button className={"erp-chip" + (vista === "pais" ? " activo" : "")} aria-pressed={vista === "pais"} onClick={() => setVista("pais")}>
            Todo el país
          </button>
        </div>
        <div
          ref={contRef}
          className="graf-leaflet"
          role="region"
          aria-label="Mapa de ventas por ciudad. Para consultar los datos con el teclado usa la lista de ciudades."
        />
        {sinUbicar > 0 && (
          <p className="erp-nota" style={{ marginTop: 8 }}>
            {sinUbicar} ventas son de ciudades que no tienen ubicación en el mapa (consúltalas en Reportes).
          </p>
        )}
      </div>

      <div>
        <h3 className="graf-subtitulo">Ventas por ciudad</h3>
        <ol className="graf-ranking">
          {filas.map((f) => (
            <li
              key={f.ciudad}
              className={hover === f.ciudad ? "activa" : ""}
              onMouseEnter={() => {
                setHover(f.ciudad);
                marcadores.current.get(f.ciudad)?.openTooltip();
              }}
              onMouseLeave={() => {
                setHover(null);
                marcadores.current.get(f.ciudad)?.closeTooltip();
              }}
            >
              <div className="graf-ranking-cab">
                <span>
                  {f.ciudad}
                  <span className="erp-nota"> · {f.estado}</span>
                </span>
                <strong>{f.ventas}</strong>
              </div>
              <div className="erp-barra-pista">
                <div className="erp-barra" style={{ width: `${(f.ventas / max) * 100}%` }} />
              </div>
              <span className="erp-nota">{formatoMXN(f.total)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
