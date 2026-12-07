import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Tipo = "exito" | "error";
interface Toast {
  id: number;
  mensaje: string;
  tipo: Tipo;
}

const Contexto = createContext<(mensaje: string, tipo?: Tipo) => void>(() => undefined);

export const useToast = () => useContext(Contexto);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const notificar = useCallback((mensaje: string, tipo: Tipo = "exito") => {
    const id = Date.now();
    setToast({ id, mensaje, tipo });
    window.setTimeout(() => setToast((t) => (t && t.id === id ? null : t)), 4000);
  }, []);

  return (
    <Contexto.Provider value={notificar}>
      {children}
      <div className="erp-toast-zona" role="status" aria-live="polite">
        {toast && <div className={`erp-toast ${toast.tipo}`}>{toast.mensaje}</div>}
      </div>
    </Contexto.Provider>
  );
}
