import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DocChantier } from '../types/chantier';

type Doc = DocChantier & { note?: string };
type Ligne = { user_id: string; outil: string; data: Doc };
const compte = vi.hoisted(() => ({ lignes: [] as Ligne[], panne: false, ecritures: 0 }));

// Petit compte en mémoire : lecture, création et mise à jour conditionnelle, comme la table outils_docs.
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => {
      let action = 'lire'; let corps: Partial<Ligne> = {};
      const filtres: [string, string][] = [];
      const lancer = () => {
        if (compte.panne) return { data: null, error: { code: 'panne' } };
        const garde = (l: Ligne) => filtres.every(([c, v]) => (c === 'data->>updatedAt' ? l.data.updatedAt : l[c as 'outil']) === v);
        if (action === 'creer') {
          if (compte.lignes.some((l) => l.user_id === corps.user_id && l.outil === corps.outil)) return { data: null, error: { code: '23505' } };
          compte.lignes.push(corps as Ligne); compte.ecritures++;
          return { data: [corps], error: null };
        }
        const trouvees = compte.lignes.filter(garde);
        if (action === 'maj') { trouvees.forEach((l) => { l.data = corps.data!; }); compte.ecritures += trouvees.length; }
        return { data: trouvees, error: null };
      };
      const q = {
        select: () => q, eq: (c: string, v: string) => { filtres.push([c, v]); return q; },
        insert: (l: Ligne) => { action = 'creer'; corps = l; return q; },
        update: (l: Partial<Ligne>) => { action = 'maj'; corps = l; return q; },
        then: (ok: (r: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve().then(lancer).then(ok, ko),
      };
      return q;
    },
  },
}));

import { useBrouillon } from './useBrouillon';

const nouveau = (p: { entreprise: string }): Doc => ({ entreprise: p.entreprise, metier: null, etape: 0, updatedAt: '' });
const distant = (note: string, updatedAt: string, outil = 'causerie'): Ligne => ({ user_id: 'u1', outil, data: { ...nouveau({ entreprise: 'Océan' }), note, updatedAt } });
const ouvrir = (user: string | null = 'u1') => renderHook(({ u }) => useBrouillon<Doc>('causerie', u, nouveau), { initialProps: { u: user } });
const duCompte = (outil = 'causerie') => compte.lignes.find((l) => l.outil === outil)?.data.note;
const attendre = { timeout: 3000 };

beforeEach(() => { compte.lignes = []; compte.panne = false; compte.ecritures = 0; localStorage.clear(); });
afterEach(() => vi.restoreAllMocks());

describe('useBrouillon et le compte', () => {
  it('ne crée rien dans le compte tant que rien n’est saisi', async () => {
    const { result, unmount } = ouvrir();
    await act(() => new Promise((r) => setTimeout(r, 900)));
    expect(result.current.etat).toBe('vide');
    unmount();
    expect(compte.lignes).toHaveLength(0);
  });
  it('enregistre dans le compte et se retrouve sur un autre appareil', async () => {
    const a = ouvrir();
    act(() => a.result.current.update({ note: 'un' }));
    expect(a.result.current.etat).toBe('appareil');
    await waitFor(() => expect(a.result.current.etat).toBe('compte'), attendre);
    act(() => a.result.current.update({ note: 'deux' }));
    await waitFor(() => expect(duCompte()).toBe('deux'), attendre);
    a.unmount();
    localStorage.clear();
    const b = ouvrir();
    await waitFor(() => expect(b.result.current.doc.note).toBe('deux'));
    expect(b.result.current.etat).toBe('compte');
  });
  it('envoie le dernier changement en quittant la page', async () => {
    const { result, unmount } = ouvrir();
    await act(() => new Promise((r) => setTimeout(r, 20)));
    act(() => result.current.update({ note: 'vite' }));
    unmount();
    await waitFor(() => expect(duCompte()).toBe('vite'));
  });
  it('fait passer dans le compte le travail commencé sans connexion', async () => {
    const { result, rerender } = ouvrir(null);
    act(() => result.current.update({ note: 'avant connexion' }));
    rerender({ u: 'u1' });
    await waitFor(() => expect(duCompte()).toBe('avant connexion'), attendre);
    expect(localStorage.getItem('certifmase-causerie:anonyme')).toBeNull();
  });
  it('garde le travail sur l’appareil en cas de panne et le dit', async () => {
    compte.panne = true;
    const { result } = ouvrir();
    act(() => result.current.update({ note: 'hors ligne' }));
    await act(() => new Promise((r) => setTimeout(r, 1000)));
    expect(result.current.etat).toBe('appareil');
    compte.panne = false;
    act(() => { window.dispatchEvent(new Event('online')); });
    await waitFor(() => expect(result.current.etat).toBe('compte'), attendre);
    expect(duCompte()).toBe('hors ligne');
  });
  it.each([[true, 'compte'], [false, 'ici']])('demande quelle version garder si les deux ont changé (%s)', async (choix, attendu) => {
    const demande = vi.spyOn(window, 'confirm').mockReturnValue(choix);
    localStorage.setItem('certifmase-causerie:u1', JSON.stringify(distant('ici', '2026-12-02T08:00:00.000Z').data));
    localStorage.setItem('certifmase-causerie:u1:version', '2026-12-01T08:00:00.000Z');
    compte.lignes = [distant('compte', '2026-12-03T08:00:00.000Z')];
    const { result } = ouvrir();
    await waitFor(() => expect(result.current.etat).toBe('compte'), attendre);
    expect(demande).toHaveBeenCalledTimes(1);
    expect([result.current.doc.note, duCompte()]).toEqual([attendu, attendu]);
  });
  it('n’écrase pas une version arrivée pendant le travail', async () => {
    const demande = vi.spyOn(window, 'confirm').mockReturnValue(true);
    compte.lignes = [distant('départ', '2026-12-01T08:00:00.000Z')];
    const { result } = ouvrir();
    await waitFor(() => expect(result.current.doc.note).toBe('départ'));
    compte.lignes = [distant('autre appareil', '2026-12-04T08:00:00.000Z')];
    act(() => result.current.update({ note: 'ici' }));
    await waitFor(() => expect(result.current.doc.note).toBe('autre appareil'), attendre);
    expect(demande).toHaveBeenCalledTimes(1);
    expect(duCompte()).toBe('autre appareil');
  });
  it('prend sans demander la version du compte si rien n’a changé ici', async () => {
    const demande = vi.spyOn(window, 'confirm');
    localStorage.setItem('certifmase-causerie:u1', JSON.stringify(distant('ancien', '2026-12-01T08:00:00.000Z').data));
    localStorage.setItem('certifmase-causerie:u1:version', '2026-12-01T08:00:00.000Z');
    compte.lignes = [distant('récent', '2026-12-03T08:00:00.000Z')];
    const { result } = ouvrir();
    await waitFor(() => expect(result.current.doc.note).toBe('récent'));
    expect(demande).not.toHaveBeenCalled();
    expect(compte.ecritures).toBe(0);
  });
  it('préremplit avec un autre outil du compte et ignore les autres personnes', async () => {
    compte.lignes = [distant('x', '2026-12-01T08:00:00.000Z', 'visite'), { ...distant('secret', '2026-12-05T08:00:00.000Z'), user_id: 'u2' }];
    const { result } = ouvrir();
    await waitFor(() => expect(result.current.doc.entreprise).toBe('Océan'));
    expect(result.current.doc.note).toBeUndefined();
  });
});
