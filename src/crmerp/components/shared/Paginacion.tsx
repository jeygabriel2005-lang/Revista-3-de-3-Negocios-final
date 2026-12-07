interface Props {
  total: number;
  porPagina: number;
  pagina: number;
  onCambiar: (pagina: number) => void;
}

export default function Paginacion({ total, porPagina, pagina, onCambiar }: Props) {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const actual = Math.min(pagina, paginas);
  const desde = total === 0 ? 0 : (actual - 1) * porPagina + 1;
  const hasta = Math.min(total, actual * porPagina);
  return (
    <nav className="erp-pag" aria-label="Paginación">
      <span className="erp-nota">
        Mostrando {desde}–{hasta} de {total}
      </span>
      <div className="erp-pag-botones">
        <button className="erp-btn chico" disabled={actual <= 1} onClick={() => onCambiar(actual - 1)}>
          ← Anterior
        </button>
        <span className="erp-nota">
          Página {actual} de {paginas}
        </span>
        <button className="erp-btn chico" disabled={actual >= paginas} onClick={() => onCambiar(actual + 1)}>
          Siguiente →
        </button>
      </div>
    </nav>
  );
}
