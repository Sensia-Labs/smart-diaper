import type { AdminUser } from '../../types/cini';

const KEY = 'cini:session:admin';

export function loadAdmin(): AdminUser | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

export function saveAdmin(admin: AdminUser | null): void {
  try {
    if (admin) window.localStorage.setItem(KEY, JSON.stringify(admin));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: session lasts until reload */
  }
}
