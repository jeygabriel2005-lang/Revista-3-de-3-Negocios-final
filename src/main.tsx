import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import PanelAccesibilidad from './accesibilidad/PanelAccesibilidad';
import {iniciarTraductor, protegerDomParaTraductor} from './accesibilidad/idioma';
import './index.css';

protegerDomParaTraductor();
iniciarTraductor();

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <PanelAccesibilidad />
  </>,
);
