import { useCallback, useEffect, useRef, useState } from 'react';
import { PROFIL_VIDE, type Profil } from '../engine/chantier/commun';
import type { DocChantier } from '../types/chantier';

export type Outil = 'accueil' | 'causerie' | 'visite' | 'prevention' | 'audit';
export type EtatBrouillon = 'vide' | 'appareil' | 'echec';
export type Maj<T> = (patch: Partial<T> | ((d: T) => Partial<T>)) => void;

const OUTILS: Outil[] = ['accueil', 'causerie', 'visite', 'prevention', 'audit'];
/** Une clé par compte : le travail d'une personne n'apparaît jamais chez une autre. */
const cle = (outil: Outil, userId: string | null) => `certifmase-${outil}:${userId ?? 'anonyme'}`;

function lire<T>(k: string): T | null {
  try {
    const v = JSON.parse(localStorage.getItem(k) ?? 'null') as T | null;
    return v && typeof v === 'object' ? v : null;
  } catch { return null; }
}
function ecrire(k: string, v: unknown): boolean {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
}

/** Reprend le nom, le métier et les risques déjà saisis dans un autre outil sur cet appareil. */
export function profilConnu(userId: string | null): Profil {
  type Source = Partial<DocChantier> & { responsable?: string; risques?: unknown };
  const duerp = lire<{ userId: string | null; doc: Source }>('certifmase-duerp');
  const siens = duerp?.doc && (duerp.userId === null || duerp.userId === userId) ? duerp.doc : null;
  const connus = [siens, ...OUTILS.map((o) => lire<Source>(cle(o, userId)))]
    .filter((d): d is Source => Boolean(d?.entreprise))
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
  if (!connus.length) return PROFIL_VIDE;
  const risques = Array.isArray(siens?.risques) ? (siens.risques as { modeleId?: string }[]).flatMap((r) => r.modeleId ?? []) : [];
  return {
    entreprise: connus[0].entreprise ?? '', metier: connus[0].metier ?? null,
    responsable: connus.find((d) => d.responsable)?.responsable ?? '', risques: [...new Set(risques)],
  };
}

/** Document enregistré sur l'appareil à chaque changement. */
export function useBrouillon<T extends DocChantier>(outil: Outil, userId: string | null, nouveau: (p: Profil) => T) {
  const charger = useCallback((): T => {
    const sien = lire<T>(cle(outil, userId));
    const anonyme = userId ? lire<T>(cle(outil, null)) : null;
    let doc = sien;
    // Travail commencé avant la connexion : il rejoint le compte.
    if (anonyme && (!sien || anonyme.updatedAt > sien.updatedAt) && ecrire(cle(outil, userId), anonyme)) {
      localStorage.removeItem(cle(outil, null));
      doc = anonyme;
    }
    const vierge = nouveau(profilConnu(userId));
    return doc ? { ...vierge, ...doc } : vierge;
  }, [outil, userId, nouveau]);

  const [doc, setDoc] = useState<T>(charger);
  const [etat, setEtat] = useState<EtatBrouillon>('vide');
  const courant = useRef(doc);

  useEffect(() => { courant.current = charger(); setDoc(courant.current); setEtat('vide'); }, [charger]);

  const update: Maj<T> = useCallback((patch) => {
    const d = courant.current;
    courant.current = { ...d, ...(typeof patch === 'function' ? patch(d) : patch), updatedAt: new Date().toISOString() };
    setDoc(courant.current);
    setEtat(ecrire(cle(outil, userId), courant.current) ? 'appareil' : 'echec');
  }, [outil, userId]);

  return { doc, update, etat };
}
