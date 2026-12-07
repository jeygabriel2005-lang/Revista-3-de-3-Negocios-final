import { NavLink, Link, Routes, Route, Navigate } from "react-router-dom";
import { ToastProvider } from "../shared/Toast";
import Resumen from "./Resumen";
import Clientes from "./Clientes";
import Seguimiento from "./Seguimiento";
import "../erp/erp.css";
import "./crm.css";

const enlaces = [
  { to: "/crm/resumen", etiqueta: "Resumen", icono: "▦" },
  { to: "/crm/clientes", etiqueta: "Clientes", icono: "☺" },
  { to: "/crm/seguimiento", etiqueta: "Seguimiento", icono: "☰" },
];

export default function CrmLayout() {
  return (
    <ToastProvider>
      <div className="erp">
        <a className="erp-skip" href="#crm-main">
          Saltar al contenido
        </a>
        <aside className="erp-sidebar" aria-label="Navegación del CRM">
          <div className="erp-marca">
            <span className="erp-marca-titulo">Tuxpan Alta Gama</span>
            <span className="erp-marca-sub">Panel CRM</span>
          </div>
          <nav>
            {enlaces.map((e) => (
              <NavLink key={e.to} to={e.to} className={({ isActive }) => "erp-nav" + (isActive ? " activo" : "")}>
                <span aria-hidden="true" className="erp-nav-icono">
                  {e.icono}
                </span>
                {e.etiqueta}
              </NavLink>
            ))}
          </nav>
          <Link to="/erp" className="erp-nav erp-nav-crm">
            <span aria-hidden="true" className="erp-nav-icono">
              ◈
            </span>
            Ir al ERP
          </Link>
          <a href="#/" className="erp-volver">
            ← Volver a la revista
          </a>
        </aside>
        <div className="erp-cuerpo">
          <header className="erp-header">
            <span className="erp-eyebrow">Clientes y ventas · Servicios publicitarios</span>
            <div className="erp-usuario" aria-label="Usuario de demostración">
              <span className="erp-avatar" aria-hidden="true">
                AD
              </span>
              Administrador
            </div>
          </header>
          <main id="crm-main" className="erp-main" tabIndex={-1}>
            <Routes>
              <Route index element={<Navigate to="/crm/resumen" replace />} />
              <Route path="resumen" element={<Resumen />} />
              <Route path="clientes" element={<Clientes />} />
              <Route path="seguimiento" element={<Seguimiento />} />
              <Route path="*" element={<Navigate to="/crm/resumen" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
