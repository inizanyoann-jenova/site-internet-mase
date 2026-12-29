/** Chemin interne vers lequel revenir après connexion (jamais un site externe). */
export function safeReturnPath(value: string | null): string {
  if (!value || !/^\/(?![/\\])/.test(value) || value.startsWith('/connexion')) return '/';
  return value;
}

export function loginUrl(returnPath: string): string {
  return `/connexion?retour=${encodeURIComponent(safeReturnPath(returnPath))}`;
}

/** Ouvre la page de connexion, puis revient à `returnPath` (par défaut : la page actuelle). */
export function goToLogin(returnPath = window.location.pathname + window.location.search): void {
  window.location.assign(loginUrl(returnPath));
}
