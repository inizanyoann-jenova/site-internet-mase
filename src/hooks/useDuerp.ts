import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { nouveauDuerp } from '../engine/duerp/duerp';
import { supabase } from '../lib/supabase';
import type { DuerpDoc } from '../types/duerp';

const CLE = 'certifmase-duerp';
export type EtatSauvegarde = 'vide' | 'appareil' | 'compte' | 'echec';

interface Brouillon { userId: string | null; doc: DuerpDoc }

function lireBrouillon(): Brouillon | null {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE) ?? 'null') as Brouillon | null;
    return brut && Array.isArray(brut.doc?.risques) && Array.isArray(brut.doc?.unites) ? brut : null;
  } catch {
    return null;
  }
}

/** Un brouillon laissé par un autre compte sur cet appareil n'est jamais repris. */
function brouillonDe(userId: string | null): DuerpDoc | null {
  const b = lireBrouillon();
  return b && (b.userId === null || b.userId === userId) ? b.doc : null;
}

function ecrireBrouillon(b: Brouillon): boolean {
  try { localStorage.setItem(CLE, JSON.stringify(b)); return true; } catch { return false; }
}

/** Document Unique enregistré sur l'appareil à chaque changement, et dans le compte une fois connecté. */
export function useDuerp(session: Session | null) {
  const userId = session?.user.id ?? null;
  const [doc, setDoc] = useState<DuerpDoc>(() => brouillonDe(userId) ?? nouveauDuerp());
  const [etat, setEtat] = useState<EtatSauvegarde>('vide');
  const [compteLu, setCompteLu] = useState<string | null>(null);
  const modifie = useRef(false);

  useEffect(() => {
    if (!userId) return;
    let actif = true;
    supabase.from('duerp_docs').select('data').eq('user_id', userId).maybeSingle().then(({ data, error }) => {
      if (!actif) return;
      const local = brouillonDe(userId);
      if (error) { if (local) setDoc(local); return; }
      const distant = data?.data as DuerpDoc | undefined;
      const localPlusRecent = local && (!distant || local.updatedAt > distant.updatedAt);
      modifie.current = Boolean(localPlusRecent && local.updatedAt > nouveauDuerp().updatedAt);
      setDoc(localPlusRecent ? { ...local } : distant ?? nouveauDuerp());
      setCompteLu(userId);
    });
    return () => { actif = false; };
  }, [userId]);

  useEffect(() => {
    if (!modifie.current) return;
    const surAppareil = ecrireBrouillon({ userId, doc });
    if (!userId || compteLu !== userId) { setEtat(surAppareil ? 'appareil' : 'echec'); return; }
    let actif = true;
    const attente = setTimeout(async () => {
      const { error } = await supabase
        .from('duerp_docs')
        .upsert({ user_id: userId, data: doc, updated_at: doc.updatedAt }, { onConflict: 'user_id' });
      if (actif) setEtat(!error ? 'compte' : surAppareil ? 'appareil' : 'echec');
    }, 800);
    return () => { actif = false; clearTimeout(attente); };
  }, [doc, userId, compteLu]);

  const update = useCallback((patch: Partial<DuerpDoc> | ((d: DuerpDoc) => Partial<DuerpDoc>)) => {
    modifie.current = true;
    setDoc((d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch), updatedAt: new Date().toISOString() }));
  }, []);

  return { doc, update, etat };
}
