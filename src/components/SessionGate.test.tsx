import { act, render, screen } from '@testing-library/react';
import { useContext } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ getSession: vi.fn(), onAuthStateChange: vi.fn() }));
vi.mock('../lib/supabase', () => ({ supabase: { auth } }));

import { SessionContext } from '../contexts/SessionContext';
import { SessionGate } from './SessionGate';

const vues: unknown[] = [];
function Page() {
  const session = useContext(SessionContext);
  vues.push(session);
  return <p>{session ? 'connecté' : 'déconnecté'}</p>;
}
const ouvrir = (adresse: string) => { window.history.replaceState(null, '', adresse); render(<SessionGate><Page /></SessionGate>); };

describe('SessionGate', () => {
  let repondre: (s: unknown) => void;
  beforeEach(() => {
    vues.length = 0;
    auth.getSession.mockReturnValue(new Promise((r) => { repondre = (session) => r({ data: { session } }); }));
    auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  });

  it('attend la connexion par lien et ne montre jamais la page comme déconnectée', async () => {
    ouvrir('/modes-operatoires/nouveau#access_token=abc&refresh_token=def');
    expect(screen.getByRole('status').textContent).toBe('Connexion en cours…');
    expect(window.location.hash).toContain('access_token');
    await act(async () => repondre({ user: { id: '1' } }));
    expect(screen.getByText('connecté')).toBeTruthy();
    expect(vues.every(Boolean)).toBe(true);
  });
  it('affiche le site normalement sans connexion', async () => {
    ouvrir('/');
    await act(async () => repondre(null));
    expect(screen.getByText('déconnecté')).toBeTruthy();
  });
  it('affiche quand même le site si Supabase ne répond pas', () => {
    vi.useFakeTimers();
    ouvrir('/');
    act(() => { vi.advanceTimersByTime(4000); });
    vi.useRealTimers();
    expect(screen.getByText('déconnecté')).toBeTruthy();
  });
  it('envoie un lien expiré vers la page de connexion', () => {
    ouvrir('/modes-operatoires/nouveau#error=access_denied&error_code=otp_expired');
    expect(window.location.pathname + window.location.search).toBe('/connexion?retour=%2Fmodes-operatoires%2Fnouveau&lien=expire');
  });
});
