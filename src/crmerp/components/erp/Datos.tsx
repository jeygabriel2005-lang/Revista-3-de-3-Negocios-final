import { useRef, useState } from "react";
import { importarCSV, restablecerEjemplo, useEstadoVentas } from "../../data/ventasStore";
import { COLUMNAS, ventasAFilas } from "../../utils/csv";
import { rangoDatos, sumaTotal, fechaMedia } from "../../utils/analitica";
import { descargarCSV, formatoMXN, formatoNumero } from "../../utils/formato";
import { useToast } from "../shared/Toast";

export default function Datos() {
  const e = useEstadoVentas();
  const notificar = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [sobre, setSobre] = useState(false);
  const { min, max } = rangoDatos(e.ventas);
  const total = sumaTotal(e.ventas);

  const leer = async (f: File | undefined) => {
    if (!f) return;
    setError("");
    if (!/\.csv$/i.test(f.name) && f.type !== "text/csv") {
      setError("El archivo debe ser .csv");
      return;
    }
    try {
      const { estado, guardado } = importarCSV(await f.text(), f.name);
      notificar(`${formatoNumero(estado.ventas.length)} ventas cargadas${guardado ? "" : " (solo mientras la página esté abierta)"}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo leer el archivo");
    }
  };

  return (
    <>
      <div className="erp-titulo">
        <h1>Datos (CSV)</h1>
        <p>Carga tu archivo de ventas y el ERP y el CRM se recalculan al instante. Todo se queda en este navegador.</p>
      </div>

      <section className="erp-card" aria-labelledby="h-imp">
        <h2 id="h-imp">Importar ventas</h2>
        <div
          className={"erp-drop" + (sobre ? " sobre" : "")}
          onDragOver={(ev) => {
            ev.preventDefault();
            setSobre(true);
          }}
          onDragLeave={() => setSobre(false)}
          onDrop={(ev) => {
            ev.preventDefault();
            setSobre(false);
            void leer(ev.dataTransfer.files[0]);
          }}
        >
          <p style={{ margin: 0 }}>Arrastra aquí tu archivo .csv o</p>
          <button className="erp-btn" onClick={() => input.current?.click()}>
            Elegir archivo
          </button>
          <input ref={input} type="file" accept=".csv,text/csv" hidden aria-label="Archivo CSV de ventas" onChange={(ev) => { void leer(ev.target.files?.[0]); ev.target.value = ""; }} />
        </div>
        {error && (
          <p className="erp-aviso error" role="alert">
            {error}
          </p>
        )}
        <p className="erp-nota" style={{ marginTop: 12 }}>
          Columnas requeridas (en cualquier orden, separadas por coma o punto y coma):
        </p>
        <p className="erp-nota">
          <code>{COLUMNAS.join(", ")}</code>
        </p>
        <div className="erp-acciones">
          <button className="erp-btn chico" onClick={() => descargarCSV("plantilla-ventas.csv", [[...COLUMNAS]])}>
            Descargar plantilla
          </button>
          <button className="erp-btn chico" onClick={() => descargarCSV("ventas-actuales.csv", ventasAFilas(e.ventas))}>
            Descargar datos actuales
          </button>
          {e.origen === "importado" && (
            <button
              className="erp-btn chico"
              onClick={() => {
                if (window.confirm("¿Volver a los datos de ejemplo? Se quitará el archivo que cargaste.")) {
                  restablecerEjemplo();
                  notificar("Datos de ejemplo restablecidos");
                }
              }}
            >
              Restablecer ejemplo
            </button>
          )}
        </div>
      </section>

      <section className="erp-card" aria-labelledby="h-res">
        <h2 id="h-res">Datos en uso</h2>
        <ul className="erp-lista-simple">
          <li>
            Archivo: <strong>{e.archivo}</strong> ({e.origen === "ejemplo" ? "ejemplo incluido" : "cargado por ti"})
          </li>
          <li>
            {formatoNumero(e.ventas.length)} ventas del {fechaMedia(min)} al {fechaMedia(max)}
          </li>
          <li>Suma de ventas: {formatoMXN(total)}</li>
          {e.ignoradas > 0 && <li>{e.ignoradas} filas ignoradas (vacías, inválidas o de totales)</li>}
        </ul>
        {e.totalDeclarado !== null && (
          <p className={"erp-aviso " + (Math.abs(e.totalDeclarado - total) < 0.5 ? "ok" : "error")}>
            {Math.abs(e.totalDeclarado - total) < 0.5
              ? `La fila de control del archivo (${formatoMXN(e.totalDeclarado)}) coincide con la suma calculada.`
              : `La fila de control del archivo dice ${formatoMXN(e.totalDeclarado)} pero la suma calculada es ${formatoMXN(total)}.`}
          </p>
        )}
        {e.avisos.map((a, i) => (
          <p key={i} className="erp-aviso">
            {a}
          </p>
        ))}
      </section>
    </>
  );
}
