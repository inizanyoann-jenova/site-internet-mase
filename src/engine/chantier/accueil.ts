import type { AccueilDoc, Arrivant, Statut } from '../../types/chantier';
import type { MetierId } from '../../types/duerp';
import { aujourdhui } from '../duerp/duerp';
import { base, risquesDuMetier, type Profil } from './commun';
import { FICHES_ENVIRONNEMENT, getFiche, type Fiche, type Quiz } from './fiches';

export const STATUTS: Statut[] = ['CDI', 'CDD', 'Intérimaire', 'Apprenti', 'Stagiaire', 'Changement de poste', "Retour d'absence"];
/** Personnes pour lesquelles l'accueil est renforcé quand le poste présente des risques particuliers. */
const RENFORCES: Statut[] = ['CDD', 'Intérimaire', 'Apprenti', 'Stagiaire'];
export const estRenforce = (a: Arrivant) => a.posteARisque && RENFORCES.includes(a.statut);

export const REGLES = [
  'Je porte les équipements de protection prévus pour ma tâche.',
  "Je prépare mon travail et je lis le mode opératoire avant de commencer.",
  "Je signale tout de suite un danger, un presqu'accident ou un accident, même sans blessure.",
  "Je m'arrête et je préviens si la situation change ou si j'ai un doute.",
  'Je garde ma zone propre et les issues dégagées.',
  'Je ne travaille pas et je ne conduis pas sous l’effet de l’alcool ou d’une drogue.',
  'Je trie les déchets et je ne verse rien dans les regards ou au sol.',
  'Je fume seulement dans les zones autorisées.',
];

const INTERDITS_COMMUNS = [
  'Retirer ou neutraliser une protection, un carter ou un arrêt d’urgence',
  "Conduire un engin ou un appareil de levage sans formation ni autorisation de l'employeur",
  'Utiliser un matériel abîmé ou dont la vérification est dépassée',
];
const INTERDITS_PAR_RISQUE: [string, string][] = [
  ['electrique', 'Intervenir sur une installation électrique sans habilitation'],
  ['incendie', 'Souder, meuler ou découper sans permis de feu'],
  ['confine', 'Entrer dans une cuve, une fosse ou un regard sans permis de pénétrer'],
  ['hauteur', 'Travailler en hauteur sans protection collective ou sans autre protection décidée avec le responsable'],
  ['ensevelissement', 'Descendre dans une fouille sans blindage ni talus prévu'],
  ['amiante', "Percer ou démonter un matériau suspecté de contenir de l'amiante"],
  ['isole', 'Faire seul une tâche dangereuse'],
  ['elagage', 'Élaguer ou abattre seul'],
];
export const interditsPour = (risques: string[]): string[] =>
  [...INTERDITS_COMMUNS, ...INTERDITS_PAR_RISQUE.filter(([r]) => risques.includes(r)).map(([, t]) => t)];

export const CIRCULATION = [
  'Je respecte le plan de circulation et la vitesse affichée.',
  "J'utilise les passages piétons et je reste loin des engins en mouvement.",
  'Je porte un vêtement haute visibilité là où circulent des véhicules ou des engins.',
  'Je me gare en marche arrière, aux places prévues.',
  'Je me présente au responsable du site à mon arrivée et à mon départ.',
];

export const ACCES_ANALYSE = [
  'Affiché au bureau et consultable sur demande auprès du responsable',
  'Dans le classeur sécurité de chaque véhicule',
  'Dans le dossier du chantier, avec le plan de prévention ou le PPSPS',
];

/** Situations types, à remplacer par des faits vécus dès que l'entreprise en a. */
const REX_TYPES: { risque: string; faits: string; lecon: string }[] = [
  { risque: 'hauteur', faits: "Une personne monte sur le dernier barreau d'un escabeau pour gagner du temps et tombe de deux mètres.", lecon: 'On prend une plateforme à la bonne hauteur, même pour une tâche courte.' },
  { risque: 'electrique', faits: "Un câble supposé hors tension est coupé. Il était alimenté par un autre tableau.", lecon: "On vérifie toujours l'absence de tension à l'endroit exact où l'on travaille." },
  { risque: 'machines', faits: 'Une meuleuse sans carter éclate son disque. Les éclats touchent un collègue à trois mètres.', lecon: 'Un outil sans protection est mis hors service le jour même.' },
  { risque: 'engins', faits: "Un piéton passe derrière un engin qui recule. Le conducteur s'arrête à temps grâce au cri d'un collègue.", lecon: 'On sépare les passages piétons et engins, et on attend un signe du conducteur.' },
  { risque: 'manutention', faits: 'Une armoire de 60 kg est portée seul dans un escalier. Lumbago et trois semaines d’arrêt.', lecon: 'Les charges lourdes sont repérées avant le chantier, avec une aide ou un second porteur prévu.' },
  { risque: 'route', faits: 'Un message lu au volant fait dévier le véhicule sur le bas-côté. Pas de blessé.', lecon: 'Le téléphone est rangé avant de démarrer. On rappelle une fois arrêté.' },
  { risque: 'incendie', faits: 'Une étincelle de meuleuse enflamme un isolant une heure après la fin du travail.', lecon: 'Une surveillance est maintenue après chaque travail par point chaud.' },
  { risque: 'chimique', faits: 'Un dégraissant versé dans une bouteille d’eau est bu par erreur.', lecon: "On ne transvase jamais un produit dans un récipient alimentaire." },
  { risque: 'deversement', faits: 'Un bidon d’huile se renverse près d’un regard. Le kit absorbant était resté au dépôt.', lecon: 'Un kit absorbant est présent dans chaque véhicule et contrôlé chaque mois.' },
  { risque: 'ecran', faits: 'Des douleurs au cou apparaissent chez plusieurs personnes après un changement de bureaux.', lecon: 'Chaque poste est réglé avec la personne dès son installation.' },
];
export const rexPour = (risques: string[]) => REX_TYPES.filter((r) => risques.includes(r.risque));

export const fichesChoisies = (doc: AccueilDoc): Fiche[] => doc.risques.map((id) => getFiche(id)).filter((f): f is Fiche => Boolean(f));

/** Risques cochés rangés par gravité, puis environnement. */
export function trierRisques(metier: MetierId | null, risques: string[]): string[] {
  const ordre = [...risquesDuMetier(metier).map((r) => r.id), ...FICHES_ENVIRONNEMENT.map((f) => f.id)];
  return ordre.filter((id) => risques.includes(id));
}

export interface QuestionPosee { question: string; choix: string[]; bonne: number; pourquoi: string }
const QUIZ_COMMUN = ['secours', 'danger-grave', 'presquaccident', 'evacuation', 'epi'];
const MAX_QUESTIONS = 12;

/** Place la bonne réponse à une position variable mais stable d'une impression à l'autre. */
function poser(quiz: Quiz, rang: number): QuestionPosee {
  const bonne = [1, 0, 2, 1, 2, 0][rang % 6];
  const choix = [...quiz.fausses];
  choix.splice(bonne, 0, quiz.bonne);
  return { question: quiz.question, choix, bonne, pourquoi: quiz.pourquoi };
}

/** Questions communes, puis au moins une sur l'environnement et les plus graves des risques choisis. */
export function questionnaire(doc: AccueilDoc): QuestionPosee[] {
  const env = doc.risques.filter((id) => FICHES_ENVIRONNEMENT.some((f) => f.id === id));
  const metier = doc.risques.filter((id) => !env.includes(id));
  const place = MAX_QUESTIONS - QUIZ_COMMUN.length - Math.min(env.length, 1);
  const ids = [...QUIZ_COMMUN, ...metier.slice(0, place), ...env].slice(0, MAX_QUESTIONS);
  return ids.map((id) => getFiche(id)!).map((f, i) => poser(f.quiz, i));
}
export const seuilReussite = (nb: number) => Math.ceil(nb * 0.8);

export function nouvelArrivant(): Arrivant {
  return { id: crypto.randomUUID(), nom: '', poste: '', statut: 'CDI', date: aujourdhui(), posteARisque: false };
}

export function nouvelAccueil(p: Profil): AccueilDoc {
  return {
    ...base(p), responsable: p.responsable, dirigeant: '', referentSse: '', santeTravail: '', representants: '',
    accesAnalyse: ACCES_ANALYSE[0], reglement: '', risques: trierRisques(p.metier, p.risques), regles: REGLES.slice(0, 5), interdits: [], circulation: [],
    exigencesClients: '', secouristes: '', rassemblement: '', trousse: '', rex: [], arrivants: [], version: 1, date: aujourdhui(),
  };
}

/** Ce qui manque, étape par étape. */
export function manquesAccueil(d: AccueilDoc): string[] {
  const env = d.risques.some((id) => FICHES_ENVIRONNEMENT.some((f) => f.id === id));
  return [
    !d.entreprise.trim() || !d.metier ? "Indiquez le nom et le métier de l'entreprise." : !d.responsable.trim() ? "Indiquez qui fait l'accueil." : '',
    d.risques.filter((id) => !FICHES_ENVIRONNEMENT.some((f) => f.id === id)).length < 3 ? 'Choisissez au moins trois risques du métier.' : !env ? "Choisissez au moins un point sur l'environnement." : '',
    !d.regles.length ? 'Cochez au moins une règle.' : !d.interdits.length ? 'Cochez au moins un travail interdit sans autorisation.' : !d.circulation.length ? 'Cochez au moins une règle de circulation.' : !d.accesAnalyse.trim() ? "Indiquez où consulter l'analyse des risques." : '',
    !d.rassemblement.trim() ? 'Indiquez le point de rassemblement.' : !d.rex.some((r) => r.faits.trim() && r.lecon.trim()) ? "Ajoutez au moins un retour d'expérience complet." : '',
    d.arrivants.some((a) => !a.nom.trim()) ? 'Complétez le nom de chaque personne, ou retirez la ligne.' : '',
    '',
  ];
}

export function conseilsAccueil(d: AccueilDoc): string[] {
  return [
    d.rex.length > 0 && d.rex.every((r) => r.type) ? "Vos retours d'expérience sont des exemples. L'auditeur attend des faits de votre entreprise ou de votre métier : remplacez-les dès que possible." : '',
    !d.secouristes.trim() ? 'Aucun secouriste indiqué dans le livret.' : '',
    !d.santeTravail.trim() ? 'Les coordonnées du service de santé au travail ne sont pas indiquées.' : '',
    !d.reglement.trim() ? "Le livret n'indique pas où lire le règlement intérieur (obligatoire à partir de 50 salariés)." : '',
  ].filter(Boolean);
}
