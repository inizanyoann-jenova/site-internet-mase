import type { DuerpDoc, LieuId, RisqueEvalue, TypeMesure, UniteTravail } from '../../types/duerp';
import { LIEUX, type RisqueModele } from './library';
import { calcCR, getNiveau, type NiveauId } from './scoring';

export const MESURE_LABELS: Record<TypeMesure, string> = {
  epc: 'Protection collective',
  orga: 'Organisation et formation',
  epi: 'Équipement individuel',
};

export const GRAVITES = ['Soins légers', 'Arrêt de travail', 'Séquelles à vie', 'Mortel'];
export const PROBABILITES = ['Très rare', 'Possible', 'Probable', 'Très probable'];

export const aujourdhui = () => new Date().toLocaleDateString('sv-SE');

export function nouveauDuerp(): DuerpDoc {
  const date = aujourdhui();
  return {
    entreprise: '', metier: null, effectif: '', adresse: '', responsable: '', participants: '', date,
    unites: [], risques: [], revisions: [{ version: 1, date, motif: 'Création du document' }],
    etape: 0, updatedAt: new Date(0).toISOString(),
  };
}

export function nouvelleUnite(lieu: LieuId, nom = LIEUX[lieu].nom): UniteTravail {
  return { id: crypto.randomUUID(), nom, lieu, effectif: 1 };
}

export function risqueDepuisModele(modele: RisqueModele, uniteId: string): RisqueEvalue {
  const { id, famille, danger, situation, dommage, gravite, probabilite } = modele;
  return {
    id: crypto.randomUUID(), uniteId, modeleId: id, famille, danger, situation, dommage,
    gravite, probabilite, mesures: [], evalue: false,
  };
}

export const scoreBrut = (r: RisqueEvalue) => r.gravite * r.probabilite;

export function scoreResiduel(r: RisqueEvalue): number {
  const a = (type: TypeMesure) => r.mesures.some((m) => m.type === type);
  return calcCR(r.gravite, r.probabilite, a('epc'), a('orga'), a('epi'));
}

export const niveauDe = (r: RisqueEvalue) => getNiveau(scoreResiduel(r));

export const parPriorite = (risques: RisqueEvalue[]) =>
  [...risques].sort((a, b) => scoreResiduel(b) - scoreResiduel(a) || scoreBrut(b) - scoreBrut(a));

export function compterNiveaux(risques: RisqueEvalue[]): Record<NiveauId, number> {
  const total: Record<NiveauId, number> = { inacceptable: 0, action: 0, surveiller: 0, acceptable: 0 };
  for (const r of risques) total[niveauDe(r).id] += 1;
  return total;
}

/** Ce qui empêche encore de produire un document complet ; `etape` indique où le corriger. */
export function pointsManquants(doc: DuerpDoc): { message: string; etape: number }[] {
  const points: { message: string; etape: number }[] = [];
  if (!doc.entreprise.trim()) points.push({ message: "Le nom de l'entreprise n'est pas renseigné.", etape: 0 });
  if (doc.unites.length === 0) points.push({ message: "Aucune équipe n'est choisie.", etape: 1 });
  for (const u of doc.unites) {
    if (!doc.risques.some((r) => r.uniteId === u.id)) points.push({ message: `Aucun risque choisi pour « ${u.nom} ».`, etape: 2 });
  }
  const reste = doc.risques.filter((r) => !r.evalue).length;
  if (reste > 0) points.push({ message: `${reste} risque${reste > 1 ? 's' : ''} à évaluer.`, etape: 3 });
  const sansAction = doc.risques.filter((r) => r.evalue && scoreResiduel(r) >= 9 && !r.action?.label.trim()).length;
  if (sansAction > 0) points.push({ message: `${sansAction} risque${sansAction > 1 ? 's' : ''} important${sansAction > 1 ? 's' : ''} sans action prévue.`, etape: 4 });
  return points;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso || '';
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
