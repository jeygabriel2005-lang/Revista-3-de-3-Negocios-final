/** Lectura en voz alta con la voz del propio navegador (no envía nada a internet). */
export const lectorDisponible = (): boolean => typeof window !== "undefined" && "speechSynthesis" in window;

let activo = 0;

const trozos = (texto: string): string[] => {
  const frases = texto.replace(/\s+/g, " ").match(/[^.!?;:]+[.!?;:]?\s*/g) ?? [];
  const r: string[] = [];
  let actual = "";
  for (const f of frases) {
    if ((actual + f).length > 200 && actual) {
      r.push(actual);
      actual = f;
    } else actual += f;
  }
  if (actual.trim()) r.push(actual);
  return r;
};

export function textoALeer(): string {
  const sel = window.getSelection()?.toString().trim();
  if (sel) return sel;
  const main = document.querySelector("main");
  return (main?.innerText ?? document.body.innerText).trim();
}

export function leer(texto: string, lang: string, alTerminar: () => void): void {
  if (!lectorDisponible() || !texto) return alTerminar();
  detener();
  const id = ++activo;
  const partes = trozos(texto);
  const voces = window.speechSynthesis.getVoices();
  const voz = voces.find((v) => v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase()) ?? voces.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
  const siguiente = (i: number) => {
    if (id !== activo) return;
    if (i >= partes.length) return alTerminar();
    const u = new SpeechSynthesisUtterance(partes[i]);
    u.lang = voz?.lang ?? lang;
    if (voz) u.voice = voz;
    u.onend = () => siguiente(i + 1);
    u.onerror = () => id === activo && alTerminar();
    window.speechSynthesis.speak(u);
  };
  siguiente(0);
}

export function detener(): void {
  activo++;
  if (lectorDisponible()) window.speechSynthesis.cancel();
}
export const pausar = (): void => {
  if (lectorDisponible()) window.speechSynthesis.pause();
};
export const reanudar = (): void => {
  if (lectorDisponible()) window.speechSynthesis.resume();
};
