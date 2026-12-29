import { setLang, t, useLang, type Lang } from '../i18n';
import './lang-switch.css';

const LANGS: [Lang, string][] = [['fr', 'Français'], ['en', 'English']];

export function LangSwitch() {
  const lang = useLang();
  return (
    <div className="lang-switch" role="radiogroup" aria-label={t('Language')}>
      {LANGS.map(([id, name]) => (
        <button key={id} type="button" role="radio" lang={id} aria-checked={lang === id}
          className={lang === id ? 'is-on' : ''} onClick={() => setLang(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}
