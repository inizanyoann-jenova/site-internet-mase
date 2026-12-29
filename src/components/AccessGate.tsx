import { useState, useEffect } from 'react';
import type { Session } from '@supabase/supabase-js';
import { goToLogin } from '../lib/login';
import { redirectToCheckout } from '../lib/stripe';
import { PAYMENT_SUSPENDED } from '../lib/paymentConfig';

interface Props {
  session: Session | null;
  onClose: () => void;
}

export function AccessGate({ session, onClose }: Props) {
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (PAYMENT_SUSPENDED && session) onClose();
  }, [session, onClose]);

  const handlePurchase = async () => {
    if (!session) return;
    setIsRedirecting(true);
    setError(null);
    try {
      await redirectToCheckout(session.user.id, session.user.email ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
      setIsRedirecting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
        {!session ? (
          <>
            <h2 className="text-xl font-bold text-[var(--mase-heading)]">
              Connexion requise
            </h2>
            <p className="mt-2 text-sm text-[var(--mase-muted)]">
              Connectez-vous pour accéder au générateur de Politique SSE.
            </p>
            <button
              type="button"
              onClick={() => goToLogin()}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50"
            >
              Se connecter
            </button>
            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full rounded-full border border-[var(--mase-border)] px-6 py-2 text-sm text-[var(--mase-muted)] transition hover:bg-gray-50"
            >
              Annuler
            </button>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold text-[var(--mase-heading)]">
              Accès à l'outil
            </h2>
            <p className="mt-2 text-sm text-[var(--mase-muted)]">
              Le générateur de Politique SSE MASE est disponible avec un accès unique.
            </p>
            <div className="mt-4 rounded-2xl bg-[var(--mase-card-strong)] p-4">
              <p className="text-lg font-bold text-[var(--mase-primary)]">29 € — accès à vie</p>
              <p className="mt-1 text-xs text-[var(--mase-muted)]">
                Paiement unique, sans abonnement. Document DOCX téléchargeable immédiatement.
              </p>
            </div>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="button"
              onClick={handlePurchase}
              disabled={isRedirecting}
              className="mt-6 w-full rounded-full bg-[var(--mase-primary)] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[var(--mase-primary-dark)] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isRedirecting ? 'Redirection vers le paiement…' : 'Accéder pour 29 €'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full rounded-full border border-[var(--mase-border)] px-6 py-2 text-sm text-[var(--mase-muted)] transition hover:bg-gray-50"
            >
              Annuler
            </button>
          </>
        )}
      </div>
    </div>
  );
}
