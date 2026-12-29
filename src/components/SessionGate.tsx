import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { SessionContext } from '../contexts/SessionContext';
import { loginUrl } from '../lib/login';
import { supabase } from '../lib/supabase';

/** Délai maximal avant d'afficher le site quand aucune connexion n'est en cours. */
const ATTENTE_MAX = 4000;

/**
 * N'affiche aucune page avant de savoir si la personne est connectée. Sinon, une page réservée
 * redirige aussitôt et efface de l'adresse le code du lien e-mail avant que Supabase l'ait lu.
 */
export function SessionGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [pret, setPret] = useState(false);
  const [parLien] = useState(() => {
    const code = new URLSearchParams(window.location.hash.slice(1));
    // Lien expiré ou déjà utilisé : la page de connexion l'explique.
    if (code.has('error_code') && window.location.pathname !== '/connexion') {
      window.history.replaceState(null, '', `${loginUrl(window.location.pathname + window.location.search)}&lien=expire`);
    }
    return code.has('access_token');
  });

  useEffect(() => {
    let actif = true;
    const fini = (s: Session | null) => { if (actif) { setSession(s); setPret(true); } };
    supabase.auth.getSession().then(({ data }) => fini(data.session), () => fini(null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => { if (actif) setSession(s); });
    const secours = parLien ? undefined : setTimeout(() => { if (actif) setPret(true); }, ATTENTE_MAX);
    return () => { actif = false; clearTimeout(secours); subscription.unsubscribe(); };
  }, [parLien]);

  if (!pret) {
    return parLien
      ? <p role="status" className="flex min-h-screen items-center justify-center bg-slate-50 text-lg text-slate-700">Connexion en cours…</p>
      : null;
  }
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
