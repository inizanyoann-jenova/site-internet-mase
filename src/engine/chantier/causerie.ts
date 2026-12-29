import type { CauserieDoc, Remontee, TypeRemontee } from '../../types/chantier';
import { aujourdhui } from '../duerp/duerp';
import { base, type Profil } from './commun';
import { getFiche } from './fiches';

export const TYPES_REMONTEE: TypeRemontee[] = ['Danger signalé', "Presqu'accident", 'Idée', 'Bonne pratique'];
export const DUREES = ['10', '15', '20', '30'];

export function nouvelleCauserie(p: Profil): CauserieDoc {
  return {
    ...base(p), themeId: null, titre: '', domaine: 'securite', points: [], questions: [],
    animateur: p.responsable, date: aujourdhui(), heure: '', duree: '15', lieu: '', participants: [], remontees: [],
  };
}

/** Un thème choisi coche d'office tous ses points et questions. */
export function choisirTheme(id: string): Partial<CauserieDoc> {
  const f = getFiche(id);
  return f ? { themeId: id, titre: f.titre, domaine: f.domaine, points: f.points, questions: f.questions } : {};
}

export const nouvelleRemontee = (type: TypeRemontee): Remontee => ({ id: crypto.randomUUID(), type, texte: '', label: '', pilote: '', echeance: '' });

/** L'équipe et l'animateur changent rarement : on les garde pour la causerie suivante. */
export const causerieSuivante = (d: CauserieDoc): CauserieDoc => ({
  ...nouvelleCauserie({ entreprise: d.entreprise, metier: d.metier, responsable: d.animateur, risques: [] }),
  participants: d.participants, duree: d.duree, lieu: d.lieu,
});

const actionIncomplete = (r: Remontee) => Boolean(r.label.trim()) && (!r.pilote.trim() || !r.echeance);

export function manquesCauserie(d: CauserieDoc): string[] {
  return [
    !d.entreprise.trim() || !d.metier ? "Indiquez le nom et le métier de l'entreprise." : !d.titre.trim() ? 'Choisissez un thème.' : '',
    !d.points.length ? 'Gardez au moins un point à aborder.' : '',
    !d.animateur.trim() ? 'Indiquez qui anime.' : !d.date ? 'Indiquez la date.' : '',
    d.remontees.some((r) => !r.texte.trim()) ? 'Décrivez chaque remontée, ou retirez la ligne.' : d.remontees.some(actionIncomplete) ? 'Ajoutez un nom et une date à chaque action.' : '',
    '',
  ];
}

export function conseilsCauserie(d: CauserieDoc): string[] {
  return [
    !d.participants.length ? 'Aucun participant indiqué : la feuille de présence sera vierge, à remplir à la main.' : '',
    !d.remontees.length ? "Aucune remontée du terrain : des lignes vides sont prévues pour les noter pendant l'échange." : '',
    d.remontees.some((r) => (r.type === 'Danger signalé' || r.type === "Presqu'accident") && !r.label.trim()) ? "Un danger ou un presqu'accident n'a pas encore d'action." : '',
  ].filter(Boolean);
}
