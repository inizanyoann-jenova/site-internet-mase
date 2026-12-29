// Cotation des risques, partagée par le Document Unique et le registre DUERP du tableau de bord.

export type NiveauId = 'acceptable' | 'surveiller' | 'action' | 'inacceptable';

export interface Niveau {
  id: NiveauId;
  label: string;
  color: string;
  bg: string;
  border: string;
}

const NIVEAUX: Record<NiveauId, Niveau> = {
  inacceptable: { id: 'inacceptable', label: 'Inacceptable', color: '#991b1b', bg: '#fef2f2', border: '#fecaca' },
  action: { id: 'action', label: 'Action requise', color: '#9a3412', bg: '#ffedd5', border: '#fb923c' },
  surveiller: { id: 'surveiller', label: 'À surveiller', color: '#92400e', bg: '#fefce8', border: '#fde047' },
  acceptable: { id: 'acceptable', label: 'Acceptable', color: '#166534', bg: '#f0fdf4', border: '#86efac' },
};

export const NIVEAUX_DU_PLUS_GRAVE: Niveau[] = [
  NIVEAUX.inacceptable, NIVEAUX.action, NIVEAUX.surveiller, NIVEAUX.acceptable,
];

export function getNiveau(score: number): Niveau {
  if (score >= 13) return NIVEAUX.inacceptable;
  if (score >= 9) return NIVEAUX.action;
  if (score >= 5) return NIVEAUX.surveiller;
  return NIVEAUX.acceptable;
}

/** Réduction apportée par les protections : collectives (EPC), organisation, individuelles (EPI). */
export function getCoeff(epc: boolean, orga: boolean, epi: boolean): number {
  if (epc && orga && epi) return 0.30;
  if (epc && orga) return 0.40;
  if (epc && epi) return 0.45;
  if (orga && epi) return 0.60;
  if (epc) return 0.50;
  if (orga) return 0.70;
  if (epi) return 0.80;
  return 1.00;
}

export function calcCR(g: number, p: number, epc: boolean, orga: boolean, epi: boolean): number {
  return Math.max(1, Math.round(g * p * getCoeff(epc, orga, epi)));
}
