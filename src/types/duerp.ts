export type MetierId = 'btp' | 'electricite' | 'maintenance' | 'soudure' | 'nettoyage' | 'logistique' | 'espaces-verts' | 'bureau';
export type LieuId = 'chantier' | 'client' | 'atelier' | 'magasin' | 'route' | 'bureau' | 'nettoyage' | 'exterieur';
export type TypeMesure = 'epc' | 'orga' | 'epi';

export interface Mesure { type: TypeMesure; label: string }

export interface UniteTravail {
  id: string;
  nom: string;
  lieu: LieuId;
  effectif: number;
}

export interface ActionPrevention { label: string; pilote: string; echeance: string }

export interface RisqueEvalue {
  id: string;
  uniteId: string;
  /** Risque d'origine dans la bibliothèque ; absent pour un risque ajouté à la main. */
  modeleId?: string;
  famille: string;
  danger: string;
  situation: string;
  dommage: string;
  /** Cotation avant protection, de 1 à 4. */
  gravite: number;
  probabilite: number;
  mesures: Mesure[];
  /** Vrai une fois la cotation confirmée par l'utilisateur. */
  evalue: boolean;
  action?: ActionPrevention;
}

export interface Revision { version: number; date: string; motif: string }

export interface DuerpDoc {
  entreprise: string;
  metier: MetierId | null;
  effectif: string;
  adresse: string;
  responsable: string;
  participants: string;
  date: string;
  unites: UniteTravail[];
  risques: RisqueEvalue[];
  revisions: Revision[];
  etape: number;
  updatedAt: string;
}
