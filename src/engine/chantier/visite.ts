import type { Aspect, Domaine, Ecart, VisiteDoc } from '../../types/chantier';
import type { MetierId } from '../../types/duerp';
import { aujourdhui } from '../duerp/duerp';
import { base, risquesDuMetier, type Profil } from './commun';

export const ASPECTS: Record<Aspect, { nom: string; aide: string }> = {
  humain: { nom: 'Les personnes', aide: 'Regardez travailler et posez des questions, sans piéger.' },
  organisation: { nom: "L'organisation", aide: 'Préparation, consignes, coordination, rangement.' },
  technique: { nom: 'Le matériel et les lieux', aide: 'Équipements, protections, produits.' },
};

export interface PointControle { id: string; aspect: Aspect; domaine: Domaine; texte: string; /** Action proposée en cas d'écart. */ action: string }
const p = (id: string, aspect: Aspect, domaine: Domaine, texte: string, action: string): PointControle => ({ id, aspect, domaine, texte, action });

const COMMUNS: PointControle[] = [
  p('h-risques', 'humain', 'securite', 'Chacun connaît les risques de sa tâche', "Reprendre les risques de la tâche avec l'équipe"),
  p('h-consignes', 'humain', 'securite', 'Les consignes et le mode opératoire sont suivis', 'Relire le mode opératoire sur place et corriger la méthode'),
  p('h-epi', 'humain', 'securite', 'Les équipements de protection sont portés et en bon état', 'Fournir ou remplacer les équipements manquants'),
  p('h-habilitations', 'humain', 'securite', 'Formations, autorisations et habilitations sont à jour', "Arrêter la tâche concernée et planifier la formation"),
  p('h-attitudes', 'humain', 'securite', 'Aucune prise de risque : précipitation, raccourci, protection retirée', "Faire arrêter la tâche et en parler avec la personne"),
  p('h-alerte', 'humain', 'securite', "Chacun sait qui prévenir et quoi faire en cas d'accident", "Rappeler la conduite à tenir et les numéros d'urgence"),
  p('h-postures', 'humain', 'sante', 'Les charges et les postures ne mettent pas le dos en danger', 'Fournir une aide à la manutention ou organiser le port à deux'),
  p('h-pauses', 'humain', 'sante', "Eau fraîche, pauses et abri sont disponibles et utilisés", "Mettre de l'eau et un abri à disposition"),
  p('h-environnement', 'humain', 'environnement', "Chacun connaît les gestes utiles : tri, kit absorbant, moteur coupé", "Faire une causerie sur les gestes pour l'environnement"),
  p('o-analyse', 'organisation', 'securite', "L'analyse des risques du chantier est sur place et à jour", "Mettre à jour l'analyse des risques et l'expliquer à l'équipe"),
  p('o-preparation', 'organisation', 'securite', 'Le travail est préparé : étapes, matériel, nombre de personnes', "Refaire un point de préparation avant de reprendre"),
  p('o-permis', 'organisation', 'securite', 'Les autorisations nécessaires sont signées : permis de feu, consignation, pénétration', "Suspendre la tâche jusqu'à l'autorisation"),
  p('o-coactivite', 'organisation', 'securite', 'Les travaux des autres entreprises sont coordonnés avec les nôtres', 'Organiser un point de coordination avec les autres entreprises'),
  p('o-rangement', 'organisation', 'securite', 'Zones de travail, passages et issues sont dégagés', 'Ranger immédiatement et prévoir un rangement quotidien'),
  p('o-secours', 'organisation', 'securite', 'Trousse complète, secouriste identifié et numéros affichés', 'Compléter la trousse et afficher les numéros'),
  p('o-hygiene', 'organisation', 'sante', "Toilettes, point d'eau et lieu de repas sont accessibles et propres", "Mettre en place ou nettoyer les installations"),
  p('o-expositions', 'organisation', 'sante', 'Les expositions au bruit, aux poussières et aux produits sont limitées', "Réorganiser les tâches pour réduire l'exposition"),
  p('o-dechets', 'organisation', 'environnement', 'Les déchets sont triés, stockés et évacués par la bonne filière', 'Installer un tri adapté et prévoir l’évacuation'),
  p('t-materiel', 'technique', 'securite', 'Le matériel est adapté, en bon état et vérifié à la bonne date', 'Mettre le matériel hors service et le faire vérifier'),
  p('t-collectif', 'technique', 'securite', 'Les protections collectives sont en place : garde-corps, carters, blindage', 'Arrêter la tâche et installer la protection'),
  p('t-balisage', 'technique', 'securite', 'La zone est balisée et signalée', 'Baliser la zone'),
  p('t-incendie', 'technique', 'securite', 'Des extincteurs adaptés, vérifiés et accessibles sont présents', 'Mettre en place un extincteur vérifié'),
  p('t-produits', 'technique', 'sante', 'Les produits sont étiquetés et leurs fiches de sécurité disponibles', "Retirer les produits sans étiquette et fournir les fiches"),
  p('t-captage', 'technique', 'sante', 'Les poussières et fumées sont captées à la source', 'Équiper les outils d’une aspiration'),
  p('t-retention', 'technique', 'environnement', 'Les liquides sont sur rétention et un kit absorbant est disponible', 'Fournir un bac de rétention et un kit absorbant'),
  p('t-fuites', 'technique', 'environnement', "Aucune fuite d'huile, de carburant ou d'eau", 'Arrêter la fuite, nettoyer et faire réparer'),
];

const PAR_RISQUE: Record<string, PointControle> = {
  hauteur: p('m-hauteur', 'technique', 'securite', 'Travail en hauteur : accès sûr, échafaudage contrôlé, harnais vérifiés', "Interdire l'accès jusqu'à la mise en conformité"),
  electrique: p('m-electrique', 'technique', 'securite', 'Coffrets fermés, câbles en bon état, consignation réalisée', 'Mettre hors tension et faire réparer'),
  levage: p('m-levage', 'technique', 'securite', 'Levage : appareil et élingues vérifiés, passage interdit sous la charge', 'Arrêter le levage et baliser la zone'),
  confine: p('m-confine', 'organisation', 'securite', 'Espace confiné : atmosphère contrôlée et surveillant dehors', "Faire sortir les personnes jusqu'au contrôle"),
  ensevelissement: p('m-fouille', 'technique', 'securite', 'Fouille : blindage ou talus, échelle et bords dégagés', 'Faire évacuer la fouille et poser le blindage'),
  amiante: p('m-amiante', 'organisation', 'sante', 'Le repérage amiante est connu avant de percer ou démonter', 'Arrêter les travaux et demander le repérage'),
  engins: p('m-engins', 'organisation', 'securite', 'Les piétons et les engins sont séparés', 'Séparer les flux et poser une signalisation'),
  'haute-pression': p('m-pression', 'technique', 'securite', 'Haute pression : flexibles contrôlés et zone interdite aux autres', 'Arrêter et remplacer les flexibles abîmés'),
  elagage: p('m-elagage', 'organisation', 'securite', 'Élagage : zone de chute vide et personne de secours au sol', 'Arrêter la coupe et baliser la zone de chute'),
  route: p('m-route', 'technique', 'securite', 'Véhicules en bon état, chargement attaché', 'Réparer le véhicule ou arrimer le chargement'),
  ecran: p('m-ecran', 'technique', 'sante', 'Les postes sur écran sont bien réglés et bien éclairés', 'Régler le poste avec la personne'),
};

/** Points communs, complétés par ceux des risques du métier. */
export function pointsPour(metier: MetierId | null): PointControle[] {
  return [...COMMUNS, ...risquesDuMetier(metier).map((r) => PAR_RISQUE[r.id]).filter(Boolean)];
}

export const POSITIFS = [
  "L'équipe a participé et posé des questions", 'Le chantier est propre et bien rangé', 'Les protections sont portées sans rappel',
  'La préparation du travail est claire', "Une bonne idée de l'équipe est à partager", 'Le tri des déchets est exemplaire',
];

export const ecartVide = (pilote: string): Ecart => ({ constat: '', label: '', pilote, echeance: '', immediate: false });

export function nouvelleVisite(pr: Profil): VisiteDoc {
  return { ...base(pr), lieu: '', activite: '', visiteur: pr.responsable, rencontres: '', date: aujourdhui(), reponses: {}, ecarts: {}, positifs: [] };
}
export const visiteSuivante = (d: VisiteDoc): VisiteDoc => nouvelleVisite({ entreprise: d.entreprise, metier: d.metier, responsable: d.visiteur, risques: [] });

export const observes = (d: VisiteDoc) => pointsPour(d.metier).filter((x) => d.reponses[x.id]);
export const enEcart = (d: VisiteDoc) => pointsPour(d.metier).filter((x) => d.reponses[x.id] === 'ecart');

export function manquesVisite(d: VisiteDoc): string[] {
  const vus = observes(d);
  const aspect = (Object.keys(ASPECTS) as Aspect[]).find((a) => !vus.some((x) => x.aspect === a));
  const incomplet = enEcart(d).find((x) => { const e = d.ecarts[x.id]; return !e?.constat.trim() || !e.label.trim() || !e.pilote.trim() || !e.echeance; });
  return [
    !d.entreprise.trim() || !d.metier ? "Indiquez le nom et le métier de l'entreprise." : !d.lieu.trim() ? 'Indiquez le lieu visité.' : !d.visiteur.trim() ? 'Indiquez qui fait la visite.' : !d.date ? 'Indiquez la date.' : '',
    aspect ? `Contrôlez au moins un point dans « ${ASPECTS[aspect].nom} ».` : '',
    incomplet ? `Complétez l'écart « ${incomplet.texte} ».` : '',
    '',
  ];
}

export function conseilsVisite(d: VisiteDoc): string[] {
  const domaines = new Set(observes(d).map((x) => x.domaine));
  const total = pointsPour(d.metier).length;
  const vus = observes(d).length;
  return [
    !domaines.has('sante') ? "Aucun point sur la santé n'a été observé." : '',
    !domaines.has('environnement') ? "Aucun point sur l'environnement n'a été observé." : '',
    vus < total / 2 ? `${vus} points observés sur ${total}. Les autres sortiront « non observé ».` : '',
    !d.positifs.length ? 'Aucun point positif noté. Les relever encourage les équipes.' : '',
  ].filter(Boolean);
}
