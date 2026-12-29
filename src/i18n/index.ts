// French / English interface. The English text is the key; a text missing from
// fr.ts simply shows in English. Saved data (notifications, times, roles…) stays
// in English in the database and is translated here, at display time.
import { useSyncExternalStore } from 'react';
import { fr, frPatterns } from './fr';

export type Lang = 'en' | 'fr';
const KEY = 'cini:lang';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'fr' || saved === 'en') return saved;
  } catch { /* storage unavailable */ }
  return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

let lang: Lang = initialLang();
const listeners = new Set<() => void>();
document.documentElement.lang = lang;

export const getLang = () => lang;
export const locale = () => (lang === 'fr' ? 'fr-FR' : 'en-US');

export function setLang(next: Lang): void {
  lang = next;
  document.documentElement.lang = next;
  try { localStorage.setItem(KEY, next); } catch { /* lasts until the app closes */ }
  listeners.forEach((fn) => fn());
}

export function useLang(): Lang {
  return useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, getLang);
}

function translate(text: string): string {
  if (Object.prototype.hasOwnProperty.call(fr, text)) return fr[text];
  for (const [pattern, to] of frPatterns) {
    const m = pattern.exec(text);
    if (m) return to(m, translate);
  }
  return text;
}

/** Translates a text; {0}, {1}… are replaced by the extra arguments. */
export function t(text: string, ...args: unknown[]): string {
  const out = lang === 'fr' ? translate(text) : text;
  return args.length ? out.replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)] ?? '')) : out;
}
