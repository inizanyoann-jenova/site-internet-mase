import type { Domaine, DocChantier } from '../../types/chantier';
import type { MetierId } from '../../types/duerp';
import { LIEUX_PAR_METIER, risquesPour, type RisqueModele } from '../duerp/library';

export const DOMAINES: Record<Domaine, string> = { securite: 'Sécurité', sante: 'Santé', environnement: 'Environnement' };

export interface Profil { entreprise: string; metier: MetierId | null; responsable: string; risques: string[] }
export const PROFIL_VIDE: Profil = { entreprise: '', metier: null, responsable: '', risques: [] };

export const base = (p: Profil): DocChantier => ({ entreprise: p.entreprise, metier: p.metier, etape: 0, updatedAt: new Date(0).toISOString() });

/** Tous les risques du métier, sans doublon, du plus grave au moins grave. */
export function risquesDuMetier(metier: MetierId | null): RisqueModele[] {
  if (!metier) return [];
  const uniques = new Map(LIEUX_PAR_METIER[metier].flatMap((l) => risquesPour(l, metier)).map((r) => [r.id, r]));
  return [...uniques.values()].sort((a, b) => b.gravite * b.probabilite - a.gravite * a.probabilite);
}

export const basculer = <T,>(liste: T[], x: T): T[] => (liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x]);
