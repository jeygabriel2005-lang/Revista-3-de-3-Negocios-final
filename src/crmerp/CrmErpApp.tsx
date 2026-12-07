import { HashRouter, Routes, Route } from "react-router-dom";
import ErpLayout from "./components/erp/ErpLayout";
import CrmLayout from "./components/crm/CrmLayout";

/** Panel interno (ERP + CRM). Vive en las rutas #/erp y #/crm; la revista sigue igual en #/ */
export default function CrmErpApp() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/erp/*" element={<ErpLayout />} />
        <Route path="/crm/*" element={<CrmLayout />} />
        <Route path="*" element={null} />
      </Routes>
    </HashRouter>
  );
}
