// Entreprise inventée, pour les tests et les aperçus.
import type { AccueilDoc, AuditDoc, CauserieDoc, PreventionDoc, VisiteDoc } from '../../types/chantier';
import { CIRCULATION, REGLES, interditsPour, nouvelAccueil, nouvelArrivant, rexPour, trierRisques } from './accueil';
import { choisirTheme, nouvelleCauserie } from './causerie';
import type { Profil } from './commun';
import { aTravailler, nouvelAudit, toutes } from './audit';
import { INSPECTION, INSTRUCTIONS, INTERFERENCES, MATERIEL, MOYENS, nouveauPlan, nouvelleExterieure, nouvelleInterference } from './prevention';
import { POSITIFS, nouvelleVisite, pointsPour } from './visite';

export const PROFIL: Profil = { entreprise: 'Électricité Océan', metier: 'electricite', responsable: 'Camille Payet', risques: [] };

export function exempleAccueil(): AccueilDoc {
  const risques = trierRisques('electricite', ['hauteur', 'electrique', 'manutention', 'coactivite', 'incendie', 'poussieres', 'route', 'chimique', 'dechets', 'deversement']);
  return {
    ...nouvelAccueil(PROFIL), dirigeant: 'Dominique Hoarau, 06 00 00 00 01', referentSse: 'Camille Payet, 06 00 00 00 02', santeTravail: 'Santé Travail Exemple, 02 00 00 00 00',
    representants: 'Alix Grondin, CSE', reglement: 'Affiché au bureau', risques, regles: REGLES, interdits: interditsPour(risques), circulation: CIRCULATION,
    exigencesClients: 'Accueil de site chez les clients industriels', secouristes: 'Sacha Robert, 06 00 00 00 03', rassemblement: 'Parking devant le dépôt', trousse: 'dans chaque véhicule',
    rex: [
      { id: 'r1', type: false, faits: "En octobre, une perceuse est tombée d'un escabeau sans toucher personne.", lecon: 'Les outils utilisés en hauteur sont attachés et la zone au sol est balisée.' },
      { id: 'r2', type: true, faits: rexPour(risques)[1].faits, lecon: rexPour(risques)[1].lecon },
    ],
    arrivants: [
      { ...nouvelArrivant(), id: 'a1', nom: 'Morgan Técher', poste: 'Électricien', statut: 'Intérimaire', date: '2027-01-04', posteARisque: true },
      { ...nouvelArrivant(), id: 'a2', nom: 'Lou Fontaine', poste: 'Aide électricien', statut: 'Changement de poste', date: '2027-01-04', posteARisque: false },
    ],
    date: '2026-12-29',
  };
}

export function exempleCauserie(): CauserieDoc {
  return {
    ...nouvelleCauserie(PROFIL), ...choisirTheme('electrique'), date: '2027-01-08', heure: '07:30', lieu: 'Dépôt',
    participants: ['Sacha Robert', 'Morgan Técher', 'Lou Fontaine', 'Alix Grondin', 'Noa Rivière'],
    remontees: [
      { id: '1', type: 'Danger signalé', texte: 'Le coffret du chantier Les Filaos ne ferme plus à clé.', label: 'Remplacer la serrure', pilote: 'Sacha Robert', echeance: '2027-01-12' },
      { id: '2', type: 'Idée', texte: 'Ranger un kit de consignation dans chaque véhicule.', label: 'Acheter quatre kits', pilote: 'Camille Payet', echeance: '2027-01-29' },
      { id: '3', type: 'Bonne pratique', texte: 'Lou photographie le tableau avant et après la consignation.', label: '', pilote: '', echeance: '' },
    ],
  };
}

export function exempleVisite(): VisiteDoc {
  const reponses = Object.fromEntries(pointsPour('electricite').filter((_, i) => i % 9 !== 8).map((x) => [x.id, 'conforme' as const]));
  return {
    ...nouvelleVisite(PROFIL), lieu: 'Chantier Les Filaos', activite: 'Pose de chemins de câbles', rencontres: 'Sacha Robert, Morgan Técher', date: '2027-01-14', positifs: [POSITIFS[0], POSITIFS[1], POSITIFS[3]],
    reponses: { ...reponses, 'h-epi': 'ecart', 'o-dechets': 'ecart', 't-captage': 'ecart' },
    ecarts: {
      'h-epi': { constat: 'Une personne perce sans lunettes.', label: 'Fournir une paire de lunettes', pilote: 'Camille Payet', echeance: '2027-01-14', immediate: true },
      'o-dechets': { constat: 'Des aérosols vides sont dans la benne à emballages.', label: 'Installer un bac pour les déchets dangereux', pilote: 'Sacha Robert', echeance: '2027-01-21', immediate: false },
      't-captage': { constat: "La perceuse à béton n'a pas d'aspiration.", label: "Équiper la perceuse d'une aspiration", pilote: 'Camille Payet', echeance: '2027-01-29', immediate: false },
    },
  };
}

export function exemplePlan(): PreventionDoc {
  const inter = (id: string, phase: string) => ({ ...nouvelleInterference('', INTERFERENCES.find((i) => i.id === id)), danger: INTERFERENCES.find((i) => i.id === id)!.danger, phase });
  return {
    ...nouveauPlan(PROFIL),
    utilisatrice: { nom: 'Conserverie du Lagon', adresse: '4 chemin des Salines, Le Port', representant: 'Maxime Lebon', telephone: '02 00 00 00 10', referent: 'Andréa Boyer, responsable maintenance' },
    exterieures: [
      { ...nouvelleExterieure(), id: 'e1', nom: 'Électricité Océan', representant: 'Camille Payet', telephone: '06 00 00 00 02', travaux: "Remplacement de l'armoire électrique", effectif: '4', arrivee: '2027-02-01', duree: '3 semaines', chef: 'Sacha Robert', qualification: "chef d'équipe habilité", suiviRenforce: 'Électriciens habilités' },
      { ...nouvelleExterieure(), id: 'e2', nom: 'Levage Austral', representant: 'Jo Rivière', telephone: '06 00 00 00 20', travaux: "Dépose et pose de l'armoire à la grue", effectif: '2', arrivee: '2027-02-03', duree: '1 jour', chef: 'Jo Rivière', qualification: 'grutier', sousTraitantDe: 'Électricité Océan', suiviRenforce: 'Grutier' },
    ],
    operation: "Remplacement de l'armoire électrique générale", lieu: 'Atelier 2, local technique', debut: '2027-02-01', fin: '2027-02-19', heures: '430', horaires: '7 h à 16 h, du lundi au vendredi', dangereux: [7, 9],
    inspectionDate: '2027-01-20', inspectionPresents: 'Maxime Lebon et Andréa Boyer (Conserverie du Lagon), Camille Payet (Électricité Océan), Jo Rivière (Levage Austral)', inspection: INSPECTION,
    amiante: 'joint', locaux: 'Sanitaires et réfectoire du site, bâtiment A', entretienLocaux: "L'entreprise utilisatrice",
    interferences: [inter('energies', "Dépose de l'ancienne armoire"), inter('activite', 'Toute la durée, l’atelier reste en production'), inter('levage', 'Levage de l’armoire le 3 février'), inter('circulation', 'Livraison du matériel'), inter('dechets', 'Évacuation des anciens équipements')],
    materiel: MATERIEL.slice(0, 4), instructions: INSTRUCTIONS, commandement: "Chaque chef d'équipe dirige ses salariés. Andréa Boyer coordonne les travaux avec la production et peut les arrêter. Pendant le levage, Jo Rivière dirige seul la manœuvre.",
    alerte: 'poste 18 du site, puis 15 ou 112', secouristes: 'Andréa Boyer (site), Sacha Robert (Électricité Océan)', rassemblement: 'Parking nord', moyens: MOYENS.slice(0, 4), date: '2027-01-22',
  };
}

export function exempleAudit(): AuditDoc {
  const doc: AuditDoc = { ...nouvelAudit(PROFIL), date: '2027-01-11', situations: ['client', 'interim', 'soustraitance'], precedent: { date: '2026-10-05', score: 41 } };
  const non = ['objectifs', 'culture-mesure', 'rex', 'seuils', 'audit-systeme', 'audit-axes', 'audit-actions', 'veille', 'st-compensation', 'exposition', 'bilan-terrain'];
  const partiel = ['indicateurs', 'plan', 'animation', 'parrain-choix', 'connaissances', 'analyse-tache', 'application', 'mise-au-travail', 'bilan-chantier', 'analyse-evenement', 'visites-frequence', 'bilan-objectifs', 'evolution-plan', 'communication'];
  doc.reponses = Object.fromEntries(toutes(doc).map((q) => [q.id, non.includes(q.id) ? 'non' : partiel.includes(q.id) ? 'partiel' : 'oui']));
  doc.suivi = Object.fromEntries(aTravailler(doc).slice(0, 8).map((q, i) => [q.id, { pilote: i % 2 ? 'Sacha Robert' : 'Camille Payet', echeance: i < 4 ? '2027-02-15' : '2027-03-31' }]));
  return doc;
}
