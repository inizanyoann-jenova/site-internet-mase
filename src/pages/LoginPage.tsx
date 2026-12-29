import { useContext, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { SessionContext } from '../contexts/SessionContext';
import { safeReturnPath } from '../lib/login';
import { supabase } from '../lib/supabase';

function errorMessage(error: { code?: string; status?: number }): string {
  if (error.code === 'email_address_not_authorized') {
    return "Cette adresse n'est pas encore autorisée à recevoir le lien de connexion.";
  }
  if (error.status === 429) return "Trop de demandes. Patientez avant de demander un nouveau lien.";
  return "L'envoi du lien a échoué. Vérifiez l'adresse et réessayez.";
}

/** Google n'est proposé que s'il est activé dans Supabase. */
function useGoogleEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
    })
      .then((res) => res.json())
      .then((settings) => { if (active) setEnabled(settings?.external?.google === true); })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return enabled;
}

export default function LoginPage() {
  const session = useContext(SessionContext) as Session | null;
  const [params] = useSearchParams();
  const returnPath = safeReturnPath(params.get('retour'));
  const googleEnabled = useGoogleEnabled();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(
    params.get('lien') === 'expire' ? 'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.' : null,
  );

  if (session) return <Navigate to={returnPath} replace />;

  const redirectTo = window.location.origin + returnPath;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus('sending');
    setError(null);
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo },
    });
    if (err) {
      setError(errorMessage(err));
      setStatus('idle');
      return;
    }
    setStatus('sent');
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-lg">
        <Link to="/" className="text-lg font-bold text-[var(--mase-primary)]">CertifMASE</Link>
        {status === 'sent' ? (
          <div role="status">
            <h1 className="mt-6 text-xl font-bold text-slate-800">Consultez vos e-mails</h1>
            <p className="mt-2 text-sm text-slate-600">
              Un lien de connexion a été envoyé à <strong>{email.trim()}</strong>. Cliquez dessus pour
              vous connecter. Pensez à regarder dans les indésirables.
            </p>
            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="mt-6 text-sm font-medium text-[var(--mase-primary)] underline"
            >
              Utiliser une autre adresse
            </button>
          </div>
        ) : (
          <>
            <h1 className="mt-6 text-xl font-bold text-slate-800">Connexion</h1>
            <p className="mt-2 text-sm text-slate-600">
              Recevez un lien de connexion par e-mail, sans mot de passe.
            </p>
            <form onSubmit={handleSubmit} className="mt-6">
              <label htmlFor="login-email" className="text-sm font-medium text-slate-700">
                Adresse e-mail
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-800"
              />
              {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={status === 'sending'}
                className="mt-4 w-full rounded-full bg-[var(--mase-primary)] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {status === 'sending' ? 'Envoi en cours…' : 'Recevoir mon lien de connexion'}
              </button>
            </form>
            {googleEnabled && (
              <button
                type="button"
                onClick={() => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })}
                className="mt-3 w-full rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Continuer avec Google
              </button>
            )}
          </>
        )}
      </div>
    </main>
  );
}
