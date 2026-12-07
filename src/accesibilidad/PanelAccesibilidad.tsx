import { useEffect, useRef, useState } from "react";
import { INICIALES, useAjustes, type Ajustes, type Contraste, type Daltonismo } from "./ajustes";
import { cambiarIdioma, IDIOMAS, idiomaActual } from "./idioma";
import { detener, leer, lectorDisponible, pausar, reanudar, textoALeer } from "./lector";
import "./accesibilidad.css";

const PASOS = [100, 115, 130, 150];

export default function PanelAccesibilidad() {
  const [a, cambiar, restablecer] = useAjustes();
  const [abierto, setAbierto] = useState(false);
  const [leyendo, setLeyendo] = useState<"no" | "leyendo" | "pausa">("no");
  const [y, setY] = useState(-200);
  const boton = useRef<HTMLButtonElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const idioma = idiomaActual();
  const lang = IDIOMAS.find((i) => i.codigo === idioma)?.voz ?? "es-MX";

  // atajo de teclado Alt + A y Esc para cerrar
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        setAbierto((v) => !v);
      }
      if (e.key === "Escape") setAbierto((v) => (v ? (boton.current?.focus(), false) : v));
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  // mover el foco al abrir y mantenerlo dentro del cuadro
  useEffect(() => {
    if (abierto) caja.current?.querySelector<HTMLElement>("button, select")?.focus();
  }, [abierto]);
  const atrapar = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !caja.current) return;
    const el = [...caja.current.querySelectorAll<HTMLElement>("button:not([disabled]), select, a[href]")];
    const primero = el[0];
    const ultimo = el[el.length - 1];
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  };

  // regla de lectura que sigue al cursor / dedo
  useEffect(() => {
    if (!a.regla) return;
    const f = (e: MouseEvent | TouchEvent) => setY("touches" in e ? e.touches[0].clientY : e.clientY);
    window.addEventListener("mousemove", f);
    window.addEventListener("touchmove", f, { passive: true });
    return () => {
      window.removeEventListener("mousemove", f);
      window.removeEventListener("touchmove", f);
    };
  }, [a.regla]);

  useEffect(() => () => detener(), []);

  const leerPagina = () => {
    setLeyendo("leyendo");
    leer(textoALeer(), lang, () => setLeyendo("no"));
  };
  const alternar = (k: keyof Ajustes) => cambiar({ [k]: !a[k] } as Partial<Ajustes>);

  const Interruptor = ({ k, etiqueta, ayuda }: { k: keyof Ajustes; etiqueta: string; ayuda: string }) => (
    <button type="button" role="switch" aria-checked={Boolean(a[k])} className="a11y-fila" onClick={() => alternar(k)}>
      <span>
        <strong>{etiqueta}</strong>
        <small>{ayuda}</small>
      </span>
      <span className="a11y-sw" aria-hidden="true" />
    </button>
  );
  const Opciones = <T extends string>({ valor, lista, onElegir, nombre }: { valor: T; lista: { v: T; t: string }[]; onElegir: (v: T) => void; nombre: string }) => (
    <div className="a11y-opciones" role="group" aria-label={nombre}>
      {lista.map((o) => (
        <button key={o.v} type="button" className={"a11y-op" + (valor === o.v ? " on" : "")} aria-pressed={valor === o.v} onClick={() => onElegir(o.v)}>
          {o.t}
        </button>
      ))}
    </div>
  );

  const hayCambios = JSON.stringify(a) !== JSON.stringify(INICIALES);

  return (
    <>
      {a.regla && <div className="a11y-regla" style={{ top: y - 28 }} aria-hidden="true" />}

      <button ref={boton} type="button" className="a11y-flotante notranslate" translate="no" aria-haspopup="dialog" aria-expanded={abierto} onClick={() => setAbierto(true)} title="Accesibilidad e idioma (Alt + A)">
        <span className="material-symbols-outlined" aria-hidden="true">
          accessibility_new
        </span>
        <span className="a11y-flotante-txt">Accesibilidad</span>
      </button>

      {abierto && (
        <div className="a11y-fondo" onClick={() => setAbierto(false)}>
          <div ref={caja} className="a11y-caja" role="dialog" aria-modal="true" aria-labelledby="a11y-t" onClick={(e) => e.stopPropagation()} onKeyDown={atrapar}>
            <div className="a11y-cab">
              <h2 id="a11y-t">Accesibilidad e idioma</h2>
              <button type="button" className="a11y-cerrar" onClick={() => (setAbierto(false), boton.current?.focus())} aria-label="Cerrar panel de accesibilidad">
                ✕
              </button>
            </div>
            <div className="a11y-cuerpo">
              <section aria-labelledby="a11y-idioma">
                <h3 id="a11y-idioma">Idioma</h3>
                <label className="a11y-sel">
                  <span className="a11y-sr">Idioma de la página</span>
                  <select value={idioma} onChange={(e) => cambiarIdioma(e.target.value)}>
                    {IDIOMAS.map((i) => (
                      <option key={i.codigo} value={i.codigo}>
                        {i.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="a11y-nota">La traducción es automática (Google Translate) y puede tener errores. Al cambiar, la página se recarga.</p>
              </section>

              <section aria-labelledby="a11y-voz">
                <h3 id="a11y-voz">Leer en voz alta</h3>
                {lectorDisponible() ? (
                  <>
                    <div className="a11y-opciones">
                      {leyendo === "no" && (
                        <button type="button" className="a11y-op on" onClick={leerPagina}>
                          ▶ Leer la página
                        </button>
                      )}
                      {leyendo === "leyendo" && (
                        <button type="button" className="a11y-op on" onClick={() => (pausar(), setLeyendo("pausa"))}>
                          ⏸ Pausar
                        </button>
                      )}
                      {leyendo === "pausa" && (
                        <button type="button" className="a11y-op on" onClick={() => (reanudar(), setLeyendo("leyendo"))}>
                          ▶ Continuar
                        </button>
                      )}
                      <button type="button" className="a11y-op" disabled={leyendo === "no"} onClick={() => (detener(), setLeyendo("no"))}>
                        ■ Detener
                      </button>
                    </div>
                    <p className="a11y-nota">Si seleccionas un texto antes, solo lee esa parte.</p>
                  </>
                ) : (
                  <p className="a11y-nota">Tu navegador no incluye lectura en voz alta.</p>
                )}
              </section>

              <section aria-labelledby="a11y-texto">
                <h3 id="a11y-texto">Tamaño del texto</h3>
                <Opciones nombre="Tamaño del texto" valor={String(a.texto)} lista={PASOS.map((p) => ({ v: String(p), t: p === 100 ? "Normal" : `${p}%` }))} onElegir={(v) => cambiar({ texto: Number(v) })} />
              </section>

              <section aria-labelledby="a11y-contraste">
                <h3 id="a11y-contraste">Contraste de color</h3>
                <Opciones<Contraste>
                  nombre="Contraste de color"
                  valor={a.contraste}
                  lista={[
                    { v: "normal", t: "Normal" },
                    { v: "oscuro", t: "Oscuro" },
                    { v: "amarillo", t: "Amarillo / negro" },
                  ]}
                  onElegir={(v) => cambiar({ contraste: v })}
                />
              </section>

              <section aria-labelledby="a11y-dalt">
                <h3 id="a11y-dalt">Daltonismo</h3>
                <Opciones<Daltonismo>
                  nombre="Filtro para daltonismo"
                  valor={a.daltonismo}
                  lista={[
                    { v: "ninguno", t: "Ninguno" },
                    { v: "protanopia", t: "Protanopia" },
                    { v: "deuteranopia", t: "Deuteranopia" },
                    { v: "tritanopia", t: "Tritanopia" },
                    { v: "acromatopsia", t: "Escala de grises" },
                  ]}
                  onElegir={(v) => cambiar({ daltonismo: v })}
                />
              </section>

              <section aria-labelledby="a11y-lec">
                <h3 id="a11y-lec">Lectura y navegación</h3>
                <Interruptor k="fuenteLegible" etiqueta="Letra más legible" ayuda="Tipografía pensada para baja visión y dislexia" />
                <Interruptor k="espaciado" etiqueta="Más espacio entre letras y líneas" ayuda="Facilita seguir el renglón" />
                <Interruptor k="regla" etiqueta="Regla de lectura" ayuda="Una franja que sigue tu cursor o dedo" />
                <Interruptor k="enlaces" etiqueta="Resaltar enlaces y botones" ayuda="Subrayado y borde visibles" />
                <Interruptor k="foco" etiqueta="Foco de teclado reforzado" ayuda="Contorno grueso al navegar con Tab" />
                <Interruptor k="cursor" etiqueta="Cursor grande" ayuda="Puntero más fácil de ver" />
                <Interruptor k="pausar" etiqueta="Detener animaciones" ayuda="Sin movimientos ni transiciones" />
              </section>
            </div>
            <div className="a11y-pie">
              <button type="button" className="a11y-op" disabled={!hayCambios} onClick={restablecer}>
                Restablecer todo
              </button>
              <span className="a11y-nota">Atajo: Alt + A · Esc para cerrar</span>
            </div>
          </div>
        </div>
      )}

      {/* filtros de color para daltonismo */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
        <defs>
          <filter id="f-protanopia">
            <feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0" />
          </filter>
          <filter id="f-deuteranopia">
            <feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0" />
          </filter>
          <filter id="f-tritanopia">
            <feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0" />
          </filter>
          <filter id="f-acromatopsia">
            <feColorMatrix type="matrix" values="0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0 0 0 1 0" />
          </filter>
        </defs>
      </svg>
    </>
  );
}
