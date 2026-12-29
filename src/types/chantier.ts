import type { MetierId } from './duerp';

export type Domaine = 'securite' | 'sante' | 'environnement';

/** Champs présents dans tous les documents du pack chantier. */
export interface DocChantier {
  entreprise: string;
  metier: MetierId | null;
  etape: number;
  updatedAt: string;
}

export interface Action { label: string; pilote: string; echeance: string }

// Accueil sécurité
export type Statut = 'CDI' | 'CDD' | 'Intérimaire' | 'Apprenti' | 'Stagiaire' | 'Changement de poste' | "Retour d'absence";
export interface Arrivant { id: string; nom: string; poste: string; statut: Statut; date: string; posteARisque: boolean }
export interface Rex { id: string; faits: string; lecon: string; /** Exemple de la bibliothèque, et non un fait vécu. */ type: boolean }
export interface AccueilDoc extends DocChantier {
  responsable: string;
  dirigeant: string;
  referentSse: string;
  santeTravail: string;
  representants: string;
  accesAnalyse: string;
  reglement: string;
  risques: string[];
  regles: string[];
  interdits: string[];
  circulation: string[];
  exigencesClients: string;
  secouristes: string;
  rassemblement: string;
  trousse: string;
  rex: Rex[];
  arrivants: Arrivant[];
  version: number;
  date: string;
}

// Causerie sécurité
export type TypeRemontee = 'Danger signalé' | "Presqu'accident" | 'Idée' | 'Bonne pratique';
export interface Remontee extends Action { id: string; type: TypeRemontee; texte: string }
export interface CauserieDoc extends DocChantier {
  themeId: string | null;
  titre: string;
  domaine: Domaine;
  points: string[];
  questions: string[];
  animateur: string;
  date: string;
  heure: string;
  duree: string;
  lieu: string;
  participants: string[];
  remontees: Remontee[];
}

// Visite de terrain
export type Aspect = 'humain' | 'organisation' | 'technique';
export interface Ecart extends Action { constat: string; immediate: boolean }
export interface VisiteDoc extends DocChantier {
  lieu: string;
  activite: string;
  visiteur: string;
  rencontres: string;
  date: string;
  /** Un point absent n'a pas été observé. */
  reponses: Record<string, 'conforme' | 'ecart'>;
  ecarts: Record<string, Ecart>;
  positifs: string[];
}

// Plan de prévention
export type Par = 'EU' | 'EE' | 'tous';
export interface EntrepriseExterieure {
  id: string;
  nom: string;
  representant: string;
  telephone: string;
  travaux: string;
  effectif: string;
  arrivee: string;
  duree: string;
  chef: string;
  qualification: string;
  /** Nom de l'entreprise qui la fait intervenir, si elle est sous-traitante. */
  sousTraitantDe: string;
  suiviRenforce: string;
}
export interface MesurePrevue { label: string; par: Par }
export interface Interference { id: string; modeleId?: string; danger: string; phase: string; mesures: MesurePrevue[] }
export interface PreventionDoc extends DocChantier {
  role: 'EE' | 'EU';
  utilisatrice: { nom: string; adresse: string; representant: string; telephone: string; referent: string };
  exterieures: EntrepriseExterieure[];
  operation: string;
  lieu: string;
  debut: string;
  fin: string;
  heures: string;
  horaires: string;
  dangereux: number[];
  inspectionDate: string;
  inspectionPresents: string;
  inspection: string[];
  amiante: '' | 'joint' | 'sans-objet' | 'a-fournir';
  locaux: string;
  entretienLocaux: string;
  interferences: Interference[];
  materiel: string[];
  instructions: string[];
  commandement: string;
  alerte: string;
  secouristes: string;
  rassemblement: string;
  moyens: string[];
  version: number;
  date: string;
}

// Audit à blanc
export type Situation = 'interim' | 'soustraitance' | 'client' | 'pret' | 'certifie';
export type ReponseAudit = 'oui' | 'partiel' | 'non';
export interface AuditDoc extends DocChantier {
  responsable: string;
  date: string;
  /** Ce qui concerne l'entreprise ; les questions des autres situations ne sont pas posées. */
  situations: Situation[];
  reponses: Record<string, ReponseAudit>;
  suivi: Record<string, { pilote: string; echeance: string }>;
  /** Résultat de l'audit à blanc précédent, pour montrer les progrès. */
  precedent: { date: string; score: number } | null;
}
