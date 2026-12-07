/**
 * Cambio de idioma de TODA la página con el traductor de Google (solo se carga si eliges un idioma distinto al español).
 * La revista está escrita en español; el traductor es automático, así que algunos textos pueden no ser perfectos.
 */
export interface Idioma {
  codigo: string;
  nombre: string;
  /** código para la lectura en voz alta */
  voz: string;
  rtl?: boolean;
}

export const IDIOMAS: Idioma[] = [
  { codigo: "es", nombre: "Español", voz: "es-MX" },
  { codigo: "en", nombre: "English", voz: "en-US" },
  { codigo: "fr", nombre: "Français", voz: "fr-FR" },
  { codigo: "pt", nombre: "Português", voz: "pt-BR" },
  { codigo: "de", nombre: "Deutsch", voz: "de-DE" },
  { codigo: "it", nombre: "Italiano", voz: "it-IT" },
  { codigo: "zh-CN", nombre: "中文", voz: "zh-CN" },
  { codigo: "ja", nombre: "日本語", voz: "ja-JP" },
  { codigo: "ko", nombre: "한국어", voz: "ko-KR" },
  { codigo: "ru", nombre: "Русский", voz: "ru-RU" },
  { codigo: "ar", nombre: "العربية", voz: "ar-SA", rtl: true },
];

const COOKIE = "googtrans";

export function idiomaActual(): string {
  const m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/);
  const c = m ? decodeURIComponent(m[1]) : "es";
  return IDIOMAS.some((i) => i.codigo === c) ? c : "es";
}

const borrarCookie = () => {
  const host = location.hostname;
  const bases = [`${COOKIE}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`];
  if (host.includes(".")) bases.push(`${COOKIE}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.${host}`, `${COOKIE}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${host}`);
  bases.forEach((b) => (document.cookie = b));
};

export function cambiarIdioma(codigo: string): void {
  borrarCookie();
  if (codigo !== "es") document.cookie = `${COOKIE}=/es/${codigo}; path=/`;
  location.reload();
}

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: { translate: { TranslateElement: new (o: object, id: string) => unknown } };
  }
}

/** Carga el traductor solo si el visitante eligió otro idioma */
export function iniciarTraductor(): void {
  const actual = idiomaActual();
  const idioma = IDIOMAS.find((i) => i.codigo === actual);
  document.documentElement.dir = idioma?.rtl ? "rtl" : "ltr";
  if (actual === "es") return;

  const caja = document.createElement("div");
  caja.id = "google_translate_element";
  caja.setAttribute("aria-hidden", "true");
  document.body.appendChild(caja);

  window.googleTranslateElementInit = () => {
    if (!window.google) return;
    new window.google.translate.TranslateElement(
      { pageLanguage: "es", includedLanguages: IDIOMAS.map((i) => i.codigo).join(","), autoDisplay: false },
      "google_translate_element",
    );
  };
  const s = document.createElement("script");
  s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  s.async = true;
  s.onerror = () => console.warn("No se pudo cargar el traductor (sin internet o bloqueado).");
  document.head.appendChild(s);
}

/**
 * React y el traductor de Google chocan cuando este envuelve los textos en <font>:
 * estas dos protecciones evitan el error "removeChild" que dejaría la página en blanco.
 */
export function protegerDomParaTraductor(): void {
  const quitar = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, hijo: T): T {
    if (hijo.parentNode !== this) return hijo;
    return quitar.call(this, hijo) as T;
  };
  const insertar = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, nuevo: T, ref: Node | null): T {
    if (ref && ref.parentNode !== this) return nuevo;
    return insertar.call(this, nuevo, ref) as T;
  };
}
