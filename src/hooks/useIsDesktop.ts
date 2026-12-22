import { useEffect, useState } from 'react';

/** Width at which the app switches from the phone layout to the desktop layout. */
export const DESKTOP_QUERY = '(min-width: 1100px)';

/** True on wide screens (laptops, desktops, landscape tablets). Updates live on resize. */
export function useIsDesktop(): boolean {
  const get = () => typeof window !== 'undefined' && window.matchMedia(DESKTOP_QUERY).matches;
  const [isDesktop, setIsDesktop] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return isDesktop;
}
