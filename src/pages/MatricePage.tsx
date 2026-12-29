// src/pages/MatricePage.tsx
import { useState, useEffect, useCallback, useRef } from 'react';
import type { Session } from '@supabase/supabase-js';
import { goToLogin } from '../lib/login';
import { supabase } from '../lib/supabase';
import { redirectToCheckout } from '../lib/stripe';
import { PAYMENT_SUSPENDED } from '../lib/paymentConfig';
import { MatriceProvider } from '../components/matrice/MatriceContext';
import { MatriceHeader } from '../components/matrice/MatriceHeader';
import { MatriceTabs } from '../components/matrice/MatriceTabs';
import { MatriceView } from '../components/matrice/views/MatriceView';
import { CollaborateursView } from '../components/matrice/views/CollaborateursView';
import { AbsencesView } from '../components/matrice/views/AbsencesView';
import { CompetencesView } from '../components/matrice/views/CompetencesView';
import { CategoriesView } from '../components/matrice/views/CategoriesView';
import { ParametresView } from '../components/matrice/views/ParametresView';
import { useMatrice } from '../components/matrice/MatriceContext';

function MatriceApp() {
  const { activeTab } = useMatrice();
  return (
    <div className="flex min-h-screen flex-col" style={{ backgroundColor: '#eef2f7' }}>
      <MatriceHeader />
      <MatriceTabs />
      <main className="mx-auto w-full max-w-[1500px] flex-1 p-5">
        {activeTab === 'matrice'        && <MatriceView />}
        {activeTab === 'collaborateurs' && <CollaborateursView />}
        {activeTab === 'absences'       && <AbsencesView />}
        {activeTab === 'competences'    && <CompetencesView />}
        {activeTab === 'categories'     && <CategoriesView />}
        {activeTab === 'parametres'     && <ParametresView />}
      </main>
    </div>
  );
}

export default function MatricePage() {
  const [session, setSession] = useState<Session | null>(null);
  const [hasPurchase, setHasPurchase] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const checkInflight = useRef(false);
  const isPolling = useRef(false);

  const checkPurchase = useCallback(async (userId: string) => {
    if (checkInflight.current) return;
    checkInflight.current = true;
    setLoading(true);
    try {
      if (PAYMENT_SUSPENDED) {
        setHasPurchase(true);
        return;
      }
      const { data } = await supabase
        .from('purchases')
        .select('id')
        .eq('user_id', userId)
        .eq('tool_slug', 'matrice-polyvalence')
        .maybeSingle();
      setHasPurchase(!!data);
    } finally {
      checkInflight.current = false;
      setLoading(false);
    }
  }, []);

  // Auth setup
  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data: { session: s } }) => {
        setSession(s);
        if (s) checkPurchase(s.user.id);
        else setLoading(false);
      })
      .catch(() => setLoading(false));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (s) checkPurchase(s.user.id);
    });
    return () => subscription.unsubscribe();
  }, [checkPurchase]);

  // Stripe return — clean URL once on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') === 'success') {
      window.history.replaceState({}, '', '/matrice-polyvalence');
      isPolling.current = true;
    }
  }, []);

  // Polling — start when session available and we're in polling mode
  useEffect(() => {
    if (!isPolling.current || !session || hasPurchase) return;
    let count = 0;
    const interval = setInterval(() => {
      checkPurchase(session.user.id);
      if (++count >= 5) {
        clearInterval(interval);
        isPolling.current = false;
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [session, hasPurchase, checkPurchase]);

  // Stop polling once purchase confirmed
  useEffect(() => {
    if (hasPurchase) isPolling.current = false;
  }, [hasPurchase]);

  async function handlePurchase() {
    if (!session) return;
    setIsRedirecting(true);
    setCheckoutError(null);
    try {
      await redirectToCheckout(
        session.user.id,
        session.user.email ?? '',
        'matrice-polyvalence',
        'Matrice de Polyvalence — MASE',
        '/matrice-polyvalence',
      );
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Erreur inconnue');
      setIsRedirecting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-sm text-slate-400">Chargement…</div>
      </div>
    );
  }

  if (!session || !hasPurchase) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center p-8"
        style={{ backgroundColor: '#eef2f7' }}
      >
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg text-center">
          <div className="text-4xl mb-4">📊</div>
          <h1 className="text-xl font-bold text-slate-800">Matrice de Polyvalence</h1>
          <p className="mt-2 text-sm text-slate-500">
            Gérez les compétences et la polyvalence de vos équipes — conforme MASE.
          </p>
          <div className="mt-4 rounded-xl bg-slate-50 p-4">
            <p className="text-lg font-bold text-[var(--mase-primary)]">29 € — accès à vie</p>
            <p className="mt-1 text-xs text-slate-400">Paiement unique, sans abonnement.</p>
          </div>
          {checkoutError && (
            <p className="mt-3 text-sm text-red-600">{checkoutError}</p>
          )}
          {!session ? (
            <button
              onClick={() => goToLogin()}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50"
            >
              Se connecter
            </button>
          ) : (
            <button
              onClick={handlePurchase}
              disabled={isRedirecting}
              className="mt-6 w-full rounded-full bg-[var(--mase-primary)] py-3 text-sm font-semibold text-white hover:opacity-90 transition disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isRedirecting ? 'Redirection vers le paiement…' : 'Accéder pour 29 €'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <MatriceProvider session={session}>
      <MatriceApp />
    </MatriceProvider>
  );
}
