import { cambiarIdioma, IDIOMAS, idiomaActual } from "./idioma";

/** Selector de idioma compacto (barra superior de la revista) */
export default function SelectorIdioma() {
  return (
    <label className="a11y-idioma notranslate" translate="no">
      <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 16 }}>
        translate
      </span>
      <span className="a11y-sr">Idioma de la página</span>
      <select value={idiomaActual()} onChange={(e) => cambiarIdioma(e.target.value)} aria-label="Idioma de la página / Page language">
        {IDIOMAS.map((i) => (
          <option key={i.codigo} value={i.codigo}>
            {i.nombre}
          </option>
        ))}
      </select>
    </label>
  );
}
