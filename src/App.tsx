import { lazy, Suspense, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Modals } from './components/Modals';
import { BienesRaicesPage } from './pages/BienesRaicesPage';
import { InicioPage } from './pages/InicioPage';
import { NegociosPage } from './pages/NegociosPage';
import { TurismoPage } from './pages/TurismoPage';
import {
  AccessibilityState,
  ActiveModal,
  PageRoute,
  UserSession,
} from './types/editorial';

const CrmErpApp = lazy(() => import('./crmerp/CrmErpApp'));

const esPanel = () => /^#\/(erp|crm)/.test(window.location.hash);

export default function App() {
  const [panel, setPanel] = useState(esPanel());
  useEffect(() => {
    const f = () => setPanel(esPanel());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  const [activeRoute, setActiveRoute] = useState<PageRoute>('inicio');
  const [accessibility, setAccessibility] = useState<AccessibilityState>({
    highContrast: false,
    textScale: 'normal',
    easyReading: false,
  });
  const [user, setUser] = useState<UserSession | null>(null);
  const [savedDestinations, setSavedDestinations] = useState<string[]>([]);
  const [activeModal, setActiveModal] = useState<ActiveModal>({ type: 'none' });

  // Sync accessibility classes onto <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('high-contrast', accessibility.highContrast);
    root.classList.toggle('easy-reading', accessibility.easyReading);
    root.classList.remove('text-scale-lg', 'text-scale-xl');
    if (accessibility.textScale === 'lg') root.classList.add('text-scale-lg');
    if (accessibility.textScale === 'xl') root.classList.add('text-scale-xl');
  }, [accessibility]);

  const handleNavigate = (route: PageRoute) => {
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleContrast = () => {
    setAccessibility((prev) => ({ ...prev, highContrast: !prev.highContrast }));
  };

  const handleCycleTextScale = () => {
    setAccessibility((prev) => ({
      ...prev,
      textScale:
        prev.textScale === 'normal'
          ? 'lg'
          : prev.textScale === 'lg'
            ? 'xl'
            : 'normal',
    }));
  };

  const handleToggleEasyReading = () => {
    setAccessibility((prev) => ({ ...prev, easyReading: !prev.easyReading }));
  };

  const handleToggleSaveDestination = (id: string) => {
    setSavedDestinations((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  if (panel) {
    return (
      <Suspense fallback={<p style={{ padding: 24 }}>Cargando panel…</p>}>
        <CrmErpApp />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <a
        href="#contenido"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('contenido')?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[10000] focus:bg-secondary focus:text-on-secondary focus:px-4 focus:py-3 focus:rounded"
      >
        Saltar al contenido
      </a>
      <Header
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        accessibility={accessibility}
        onToggleContrast={handleToggleContrast}
        onCycleTextScale={handleCycleTextScale}
        onToggleEasyReading={handleToggleEasyReading}
        user={user}
        onOpenAuth={(mode) => setActiveModal({ type: 'auth', mode })}
        onLogout={() => setUser(null)}
      />

      <main id="contenido" tabIndex={-1} className="w-full pt-[116px] bg-surface flex-1 outline-none">
        {activeRoute === 'inicio' && (
          <InicioPage
            onNavigate={handleNavigate}
            onOpenCitizenRegister={() =>
              setActiveModal({
                type: 'auth',
                mode: 'register',
                preselectedRole: 'ciudadano',
              })
            }
            onOpenMediaKit={() => setActiveModal({ type: 'media-kit' })}
            onOpenContact={() => setActiveModal({ type: 'legal', doc: 'contacto' })}
          />
        )}

        {activeRoute === 'turismo' && (
          <TurismoPage
            onSelectDestination={(destination) =>
              setActiveModal({ type: 'destination', destination })
            }
            savedDestinations={savedDestinations}
          />
        )}

        {activeRoute === 'negocios' && <NegociosPage />}

        {activeRoute === 'bienes-raices' && <BienesRaicesPage />}
      </main>

      <Footer
        onNavigate={handleNavigate}
        onOpenLegal={(doc) => setActiveModal({ type: 'legal', doc })}
      />

      <Modals
        modal={activeModal}
        onClose={() => setActiveModal({ type: 'none' })}
        onAuthSuccess={(session) => setUser(session)}
        savedDestinations={savedDestinations}
        onToggleSaveDestination={handleToggleSaveDestination}
      />
    </div>
  );
}
