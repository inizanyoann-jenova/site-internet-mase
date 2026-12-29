import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PROFIL_VIDE, type Profil } from '../engine/chantier/commun';
import type { DocChantier } from '../types/chantier';

export type Outil = 'accueil' | 'causerie' | 'visite' | 'prevention' | 'audit';
export type EtatBrouillon = 'vide' | 'appareil' | 'compte' | 'echec';
export type Maj<T> = (patch: Partial<T> | ((d: T) => Partial<T>)) => void;

const OUTILS: Outil[] = ['accueil', 'causerie', 'visite', 'prevention', 'audit'];
/** Une clé par compte : le travail d'une personne n'apparaît jamais chez une autre. */
const cle = (outil: Outil, userId: string | null) => `certifmase-${outil}:${userId ?? 'anonyme'}`;

/** Version du compte (son `updatedAt`) sur laquelle repose le travail de cet appareil. */
const cleVersion = (outil: Outil, userId: string) => `${cle(outil, userId)}:version`;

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

const quand = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
/** Deux appareils ont modifié le même document : la personne choisit, rien n'est écrasé en silence. */
const prendreCompte = (duCompte: string, dIci: string) => window.confirm(
  `Ce document a aussi été modifié ailleurs.\n\nVersion de votre compte : ${quand(duCompte)}\nVersion de cet appareil : ${quand(dIci)}\n\nOK : reprendre la version du compte.\nAnnuler : garder celle de cet appareil.`,
);

/** Document enregistré sur l'appareil à chaque changement, et dans le compte une fois connecté. */
export function useBrouillon<T extends DocChantier>(outil: Outil, userId: string | null, nouveau: (p: Profil) => T) {
  const charger = useCallback((): T => {
    const sien = lire<T>(cle(outil, userId));
    const anonyme = userId ? lire<T>(cle(outil, null)) : null;
    let doc = sien;
    // Travail commencé avant la connexion : il rejoint le compte.
    if (userId && anonyme && (!sien || anonyme.updatedAt > sien.updatedAt) && ecrire(cle(outil, userId), anonyme)) {
      localStorage.removeItem(cle(outil, null));
      // Il ne repose sur aucune version du compte : s'il en existe une, il faudra choisir.
      localStorage.removeItem(cleVersion(outil, userId));
      doc = anonyme;
    }
    const vierge = nouveau(profilConnu(userId));
    return doc ? { ...vierge, ...doc } : vierge;
  }, [outil, userId, nouveau]);

  const [doc, setDoc] = useState<T>(charger);
  const [etat, setEtat] = useState<EtatBrouillon>('vide');
  const courant = useRef(doc);
  const planifier = useRef<() => void>(() => {});

  useEffect(() => {
    courant.current = charger();
    setDoc(courant.current);
    setEtat('vide');
    if (!userId) return;

    const version = (o: Outil) => { try { return localStorage.getItem(cleVersion(o, userId)); } catch { return null; } };
    const noter = (o: Outil, v: string) => { try { localStorage.setItem(cleVersion(o, userId), v); } catch { /* stockage plein ou refusé */ } };
    const table = () => supabase.from('outils_docs');
    let base = version(outil);
    // Dernier état de ce document ; il reste valable si la page change pendant un envoi.
    let local = courant.current;
    let existe = Boolean(lire<T>(cle(outil, userId)));
    let actif = true;
    let pret = false;
    let occupe = false;
    let attente: ReturnType<typeof setTimeout> | undefined;

    const adopter = (d: T) => {
      base = d.updatedAt;
      noter(outil, base);
      ecrire(cle(outil, userId), d);
      local = { ...nouveau(profilConnu(userId)), ...d };
      existe = true;
      if (actif) { courant.current = local; setDoc(local); setEtat('compte'); }
    };

    /** Compare avec le compte. Répond vrai s'il reste une version locale à envoyer. */
    const accorder = (distant: T | undefined): boolean => {
      if (!distant) { base = null; return existe; }
      if (existe && distant.updatedAt === local.updatedAt) { base = distant.updatedAt; noter(outil, base); if (actif) setEtat('compte'); return false; }
      const inchangeIci = !existe || local.updatedAt === base;
      if (inchangeIci || (distant.updatedAt !== base && prendreCompte(distant.updatedAt, local.updatedAt))) { adopter(distant); return false; }
      base = distant.updatedAt;
      noter(outil, base);
      return true;
    };

    const relire = async (): Promise<boolean | null> => {
      const { data, error } = await table().select('outil, data').eq('user_id', userId);
      if (error || !actif) return null;
      const lignes = (data ?? []) as { outil: Outil; data: T }[];
      // Les autres outils servent à préremplir le nom, le métier et la personne responsable.
      for (const l of lignes) {
        if (l.outil !== outil && OUTILS.includes(l.outil) && !lire(cle(l.outil, userId)) && ecrire(cle(l.outil, userId), l.data)) noter(l.outil, l.data.updatedAt);
      }
      const reste = accorder(lignes.find((l) => l.outil === outil)?.data);
      if (!existe) { local = charger(); courant.current = local; setDoc(local); }
      return reste;
    };

    const envoyer = async () => {
      clearTimeout(attente);
      if (occupe || !existe || local.updatedAt === base) return;
      occupe = true;
      try {
        if (!pret) {
          const reste = await relire();
          if (reste === null) return;
          pret = true;
          if (!reste) return;
        }
        for (let essai = 0; essai < 3 && local.updatedAt !== base; essai++) {
          const envoi = local;
          const ligne = { data: envoi, updated_at: envoi.updatedAt };
          // N'écrit que si le compte contient encore la version connue ici.
          const { data, error } = base
            ? await table().update(ligne).eq('user_id', userId).eq('outil', outil).eq('data->>updatedAt', base).select('outil')
            : await table().insert({ user_id: userId, outil, ...ligne }).select('outil');
          if (error && error.code !== '23505') return;
          if (!error && data?.length) {
            base = envoi.updatedAt;
            noter(outil, base);
            if (actif && local === envoi) setEtat('compte');
          } else if (!(await relire())) return;
        }
      } catch { /* hors ligne : le travail reste sur l'appareil et repartira plus tard */ } finally {
        occupe = false;
        if (actif && existe && local.updatedAt !== base) attente = setTimeout(envoyer, 30_000);
      }
    };

    planifier.current = () => {
      local = courant.current;
      existe = true;
      clearTimeout(attente);
      attente = setTimeout(envoyer, 800);
    };
    const quitter = () => { if (document.visibilityState === 'hidden') void envoyer(); };
    const revenir = () => { void envoyer(); };
    document.addEventListener('visibilitychange', quitter);
    window.addEventListener('online', revenir);

    occupe = true;
    relire().then((reste) => { pret = reste !== null; occupe = false; if (reste || (pret && existe && local.updatedAt !== base)) void envoyer(); }, () => { occupe = false; });

    return () => {
      if (pret) void envoyer();
      actif = false;
      clearTimeout(attente);
      planifier.current = () => {};
      document.removeEventListener('visibilitychange', quitter);
      window.removeEventListener('online', revenir);
    };
  }, [charger, nouveau, outil, userId]);

  const update: Maj<T> = useCallback((patch) => {
    const d = courant.current;
    courant.current = { ...d, ...(typeof patch === 'function' ? patch(d) : patch), updatedAt: new Date().toISOString() };
    setDoc(courant.current);
    setEtat(ecrire(cle(outil, userId), courant.current) ? 'appareil' : 'echec');
    planifier.current();
  }, [outil, userId]);

  return { doc, update, etat };
}
