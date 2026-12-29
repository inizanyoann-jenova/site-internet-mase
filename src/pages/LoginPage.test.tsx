import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const signInWithOtp = vi.hoisted(() => vi.fn());
vi.mock('../lib/supabase', () => ({ supabase: { auth: { signInWithOtp, signInWithOAuth: vi.fn() } } }));

import { SessionContext } from '../contexts/SessionContext';
import { safeReturnPath } from '../lib/login';
import LoginPage from './LoginPage';

const mockSettings = (google: boolean) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: async () => ({ external: { google } }) }));

function renderPage(session: unknown = null) {
  render(
    <SessionContext.Provider value={session as never}>
      <MemoryRouter initialEntries={['/connexion?retour=%2Fdashboard']}>
        <Routes>
          <Route path="/connexion" element={<LoginPage />} />
          <Route path="/dashboard" element={<p>Tableau de bord</p>} />
        </Routes>
      </MemoryRouter>
    </SessionContext.Provider>,
  );
}

function submit() {
  fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: 'test@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: /recevoir mon lien/i }));
}

describe('LoginPage', () => {
  beforeEach(() => { signInWithOtp.mockReset(); mockSettings(false); });

  it('envoie le lien et ramène vers la page demandée', async () => {
    signInWithOtp.mockResolvedValue({ error: null });
    renderPage();
    submit();
    expect(await screen.findByText('Consultez vos e-mails')).toBeTruthy();
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'test@example.com',
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    expect(screen.queryByText('Continuer avec Google')).toBeNull();
  });

  it("explique qu'une adresse n'est pas autorisée", async () => {
    signInWithOtp.mockResolvedValue({ error: { code: 'email_address_not_authorized', status: 400 } });
    renderPage();
    submit();
    expect((await screen.findByRole('alert')).textContent).toMatch(/pas encore autorisée/);
  });

  it('propose Google seulement quand il est activé', async () => {
    mockSettings(true);
    renderPage();
    expect(await screen.findByText('Continuer avec Google')).toBeTruthy();
  });

  it('redirige un utilisateur déjà connecté', () => {
    renderPage({ user: { id: '1' } });
    expect(screen.getByText('Tableau de bord')).toBeTruthy();
  });

  it('refuse un retour vers un site externe', () => {
    for (const bad of [null, 'https://exemple.com', '//exemple.com', '/\\exemple.com', '/connexion']) {
      expect(safeReturnPath(bad)).toBe('/');
    }
    expect(safeReturnPath('/dashboard/rejoindre?token=abc')).toBe('/dashboard/rejoindre?token=abc');
  });
});
