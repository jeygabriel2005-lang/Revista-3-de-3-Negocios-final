import { NavLink, Link, Routes, Route, Navigate } from "react-router-dom";
import { ToastProvider } from "../shared/Toast";
import Dashboard from "./Dashboard";
import Ventas from "./Ventas";
import Servicios from "./Servicios";
import Finanzas from "./Finanzas";
import Reportes from "./Reportes";
import Datos from "./Datos";
import "./erp.css";

const enlaces = [
  { to: "/erp/dashboard", etiqueta: "Dashboard", icono: "▦" },
  { to: "/erp/ventas", etiqueta: "Ventas", icono: "☰" },
  { to: "/erp/servicios", etiqueta: "Servicios", icono: "◧" },
  { to: "/erp/finanzas", etiqueta: "Finanzas", icono: "$" },
  { to: "/erp/reportes", etiqueta: "Reportes", icono: "▤" },
  { to: "/erp/datos", etiqueta: "Datos (CSV)", icono: "⇪" },
];

export default function ErpLayout() {
  return (
    <ToastProvider>
      <div className="erp">
        <a className="erp-skip" href="#erp-main">
          Saltar al contenido
        </a>
        <aside className="erp-sidebar" aria-label="Navegación del ERP">
          <div className="erp-marca">
            <span className="erp-marca-titulo">Tuxpan Alta Gama</span>
            <span className="erp-marca-sub">Panel ERP</span>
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
          <Link to="/crm" className="erp-nav erp-nav-crm">
            <span aria-hidden="true" className="erp-nav-icono">
              ◈
            </span>
            Ir al CRM
          </Link>
          <a href="#/" className="erp-volver">
            ← Volver a la revista
          </a>
        </aside>
        <div className="erp-cuerpo">
          <header className="erp-header">
            <span className="erp-eyebrow">Gestión de ventas · Servicios publicitarios</span>
            <div className="erp-usuario" aria-label="Usuario de demostración">
              <span className="erp-avatar" aria-hidden="true">
                AD
              </span>
              Administrador
            </div>
          </header>
          <main id="erp-main" className="erp-main" tabIndex={-1}>
            <Routes>
              <Route index element={<Navigate to="/erp/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="ventas" element={<Ventas />} />
              <Route path="servicios" element={<Servicios />} />
              <Route path="finanzas" element={<Finanzas />} />
              <Route path="reportes" element={<Reportes />} />
              <Route path="datos" element={<Datos />} />
              <Route path="*" element={<Navigate to="/erp/dashboard" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
