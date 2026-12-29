// Bibliothèque de risques du Document Unique. Les cotations sont des propositions que l'utilisateur confirme.
import type { LieuId, Mesure, MetierId } from '../../types/duerp';

export const METIERS: { id: MetierId; label: string; exemple: string }[] = [
  { id: 'btp', label: 'Bâtiment et travaux publics', exemple: 'Gros œuvre, second œuvre, VRD' },
  { id: 'electricite', label: 'Électricité', exemple: 'Courants forts et faibles, sécurité incendie' },
  { id: 'maintenance', label: 'Maintenance industrielle', exemple: 'Mécanique, automatisme, CVC' },
  { id: 'soudure', label: 'Chaudronnerie et soudure', exemple: 'Tuyauterie, métallerie' },
  { id: 'nettoyage', label: 'Nettoyage industriel', exemple: 'Haute pression, hygiène des locaux' },
  { id: 'logistique', label: 'Transport et logistique', exemple: 'Entrepôt, livraison, levage' },
  { id: 'espaces-verts', label: 'Espaces verts', exemple: 'Élagage, entretien, paysage' },
  { id: 'bureau', label: 'Études et services', exemple: "Bureau d'études, conseil, contrôle" },
];

export const LIEUX: Record<LieuId, { nom: string; detail: string }> = {
  chantier: { nom: 'Chantier', detail: 'Équipes sur les chantiers' },
  client: { nom: 'Intervention chez le client', detail: 'Dépannage, pose, maintenance sur site' },
  atelier: { nom: 'Atelier', detail: 'Fabrication, réparation, préparation' },
  magasin: { nom: 'Magasin et stockage', detail: 'Réception, rangement, expédition' },
  route: { nom: 'Déplacements professionnels', detail: 'Trajets entre les sites, livraisons' },
  bureau: { nom: 'Bureaux', detail: 'Administratif, études, direction' },
  nettoyage: { nom: 'Équipes de nettoyage', detail: 'Entretien des locaux et des équipements' },
  exterieur: { nom: 'Travaux en extérieur', detail: 'Espaces verts, voirie, terrains' },
};

export const LIEUX_PAR_METIER: Record<MetierId, LieuId[]> = {
  btp: ['chantier', 'magasin', 'route', 'bureau'],
  electricite: ['client', 'chantier', 'magasin', 'route', 'bureau'],
  maintenance: ['client', 'atelier', 'magasin', 'route', 'bureau'],
  soudure: ['atelier', 'chantier', 'magasin', 'route', 'bureau'],
  nettoyage: ['nettoyage', 'client', 'route', 'bureau'],
  logistique: ['magasin', 'route', 'bureau'],
  'espaces-verts': ['exterieur', 'atelier', 'route', 'bureau'],
  bureau: ['bureau', 'route', 'client'],
};

export const FAMILLES = [
  'Chutes de plain-pied', 'Chutes de hauteur', 'Manutention manuelle', 'Risques mécaniques', 'Risques électriques',
  'Risques chimiques', 'Risques biologiques', 'Ambiances physiques', 'Incendie / ATEX', 'Risques ergonomiques',
  'Risques psychosociaux', 'Circulation / Déplacements', 'Co-activité', 'Autre',
];

export interface RisqueModele {
  id: string;
  famille: string;
  danger: string;
  situation: string;
  dommage: string;
  lieux: LieuId[];
  /** Si présent, le risque n'est proposé que pour ces métiers. */
  metiers?: MetierId[];
  gravite: number;
  probabilite: number;
  mesures: Mesure[];
  actions: string[];
}

const epc = (label: string): Mesure => ({ type: 'epc', label });
const orga = (label: string): Mesure => ({ type: 'orga', label });
const epi = (label: string): Mesure => ({ type: 'epi', label });

export const RISQUES: RisqueModele[] = [
  {
    id: 'hauteur', famille: 'Chutes de hauteur', danger: 'Travail en hauteur',
    situation: 'Travail sur toiture, échafaudage, nacelle, échelle ou escabeau',
    dommage: 'Fractures, traumatisme grave, décès', lieux: ['chantier', 'client', 'atelier', 'nettoyage', 'exterieur'],
    gravite: 4, probabilite: 3,
    mesures: [epc('Garde-corps ou échafaudage conforme'), epc('Nacelle ou plateforme individuelle roulante'), orga('Formation au travail en hauteur'), orga("Vérification du matériel d'accès"), epi('Harnais et longe vérifiés')],
    actions: ['Remplacer les échelles par des plateformes individuelles', 'Former les équipes au travail en hauteur', 'Planifier la vérification périodique des harnais et échafaudages'],
  },
  {
    id: 'plain-pied', famille: 'Chutes de plain-pied', danger: 'Glissade ou trébuchement',
    situation: 'Sol encombré, glissant ou irrégulier, câbles au sol',
    dommage: 'Entorses, contusions, fractures', lieux: ['chantier', 'client', 'atelier', 'magasin', 'bureau', 'nettoyage', 'exterieur'],
    gravite: 2, probabilite: 3,
    mesures: [epc('Allées dégagées et éclairées'), epc('Revêtement antidérapant'), orga('Rangement en fin de poste'), orga('Balisage des sols mouillés'), epi('Chaussures de sécurité antidérapantes')],
    actions: ["Mettre en place un rangement quotidien de la zone de travail", "Améliorer l'éclairage des circulations", 'Supprimer les câbles au sol'],
  },
  {
    id: 'manutention', famille: 'Manutention manuelle', danger: 'Port de charges lourdes',
    situation: 'Levage, transport ou pose manuelle de matériel',
    dommage: 'Mal de dos, lumbago, troubles musculosquelettiques', lieux: ['chantier', 'client', 'atelier', 'magasin', 'nettoyage', 'exterieur'],
    gravite: 3, probabilite: 3,
    mesures: [epc('Aide à la manutention : diable, transpalette, palan'), orga('Port de charge à deux'), orga('Formation gestes et postures'), epi('Gants de manutention'), epi('Chaussures de sécurité')],
    actions: ['Acheter des aides à la manutention', 'Former les équipes aux gestes et postures', 'Limiter le poids des colis à la commande'],
  },
  {
    id: 'electrique', famille: 'Risques électriques', danger: 'Contact avec une pièce sous tension',
    situation: "Intervention sur ou à proximité d'une installation électrique",
    dommage: 'Électrisation, brûlures, électrocution', lieux: ['chantier', 'client', 'atelier'],
    gravite: 4, probabilite: 2,
    mesures: [epc('Consignation et vérification d’absence de tension'), epc('Protection différentielle 30 mA'), orga('Habilitation électrique à jour'), orga("Vérification périodique de l'installation"), epi('Gants isolants et écran facial')],
    actions: ['Mettre à jour les habilitations électriques', 'Rédiger une procédure de consignation', 'Équiper chaque équipe d’un kit de consignation'],
  },
  {
    id: 'machines', famille: 'Risques mécaniques', danger: 'Machines et outils tranchants ou tournants',
    situation: 'Utilisation de meuleuse, perceuse, scie ou machine fixe',
    dommage: 'Coupures, écrasement, amputation, projection dans les yeux', lieux: ['chantier', 'client', 'atelier', 'exterieur'],
    gravite: 3, probabilite: 3,
    mesures: [epc('Carters et protections en place'), epc("Arrêt d'urgence accessible"), orga('Formation à l’utilisation des machines'), orga('Contrôle des outils avant usage'), epi('Lunettes de protection'), epi('Gants adaptés, sauf machine tournante')],
    actions: ['Vérifier la conformité des machines', 'Retirer du service les outils sans protection', 'Rédiger une fiche de poste par machine'],
  },
  {
    id: 'levage', famille: 'Risques mécaniques', danger: 'Chute de charge pendant un levage',
    situation: 'Levage avec grue, palan ou chariot',
    dommage: 'Écrasement, décès', lieux: ['chantier', 'atelier', 'magasin'],
    gravite: 4, probabilite: 2,
    mesures: [epc('Zone de levage balisée'), orga('CACES et autorisation de conduite'), orga('Vérification périodique des appareils et élingues'), orga('Chef de manœuvre désigné'), epi('Casque et chaussures de sécurité')],
    actions: ['Tenir un registre des élingues et accessoires', 'Renouveler les CACES arrivant à échéance', "Établir un plan de levage type"],
  },
  {
    id: 'chute-objet', famille: 'Risques mécaniques', danger: "Chute d'objets",
    situation: 'Travail sous un poste en hauteur ou stockage en hauteur',
    dommage: 'Traumatisme crânien, fractures', lieux: ['chantier', 'atelier', 'magasin', 'client'],
    gravite: 3, probabilite: 2,
    mesures: [epc('Plinthes, filets ou lisses de rayonnage'), epc('Balisage de la zone au sol'), orga('Contrôle périodique des rayonnages'), epi('Casque de protection'), epi('Chaussures de sécurité')],
    actions: ['Faire contrôler les rayonnages', 'Attacher les outils utilisés en hauteur'],
  },
  {
    id: 'chimique', famille: 'Risques chimiques', danger: 'Produits dangereux',
    situation: 'Utilisation de solvants, colles, peintures, acides ou dégraissants',
    dommage: 'Brûlures, allergies, intoxication, maladie', lieux: ['chantier', 'client', 'atelier', 'magasin', 'nettoyage', 'exterieur'],
    gravite: 3, probabilite: 2,
    mesures: [epc('Aspiration ou ventilation'), epc('Stockage sur rétention'), orga('Fiches de données de sécurité disponibles'), orga('Remplacement par un produit moins dangereux'), epi('Gants chimiques et lunettes'), epi('Masque adapté')],
    actions: ["Faire l'inventaire des produits et de leurs fiches de sécurité", 'Remplacer les produits les plus dangereux', 'Installer un rince-œil'],
  },
  {
    id: 'poussieres', famille: 'Risques chimiques', danger: 'Poussières et silice',
    situation: 'Perçage, découpe, ponçage ou démolition',
    dommage: 'Maladies respiratoires, silicose, cancer', lieux: ['chantier', 'client', 'atelier'], metiers: ['btp', 'electricite', 'maintenance', 'soudure'],
    gravite: 4, probabilite: 3,
    mesures: [epc('Outils avec aspiration à la source'), epc("Travail à l'humide"), orga('Nettoyage par aspiration, sans balayage'), orga('Suivi par la médecine du travail'), epi('Masque FFP3')],
    actions: ["Équiper les outils d'une aspiration", 'Former les équipes au risque silice'],
  },
  {
    id: 'amiante', famille: 'Risques chimiques', danger: "Présence possible d'amiante",
    situation: 'Travaux dans un bâtiment construit avant juillet 1997',
    dommage: 'Cancer du poumon, asbestose', lieux: ['chantier', 'client'], metiers: ['btp', 'electricite', 'maintenance', 'soudure'],
    gravite: 4, probabilite: 2,
    mesures: [orga('Repérage amiante demandé avant travaux'), orga('Formation amiante sous-section 4'), orga('Mode opératoire amiante'), epc('Confinement et aspiration à très haute efficacité'), epi('Protection respiratoire et combinaison jetable')],
    actions: ['Demander systématiquement le repérage avant travaux', 'Former les intervenants en sous-section 4'],
  },
  {
    id: 'fumees', famille: 'Risques chimiques', danger: 'Fumées de soudage',
    situation: 'Soudage, oxycoupage ou gougeage',
    dommage: 'Irritation, maladies respiratoires, cancer', lieux: ['atelier', 'chantier', 'client'], metiers: ['soudure', 'maintenance'],
    gravite: 4, probabilite: 3,
    mesures: [epc('Torche aspirante ou bras aspirant'), epc('Ventilation générale'), orga('Suivi par la médecine du travail'), epi('Cagoule ventilée'), epi('Gants et vêtements de soudeur')],
    actions: ['Installer une aspiration à chaque poste de soudage', 'Équiper les soudeurs de cagoules ventilées'],
  },
  {
    id: 'incendie', famille: 'Incendie / ATEX', danger: 'Incendie ou explosion',
    situation: 'Travaux par point chaud, stockage de produits inflammables, défaut électrique',
    dommage: 'Brûlures, intoxication, décès', lieux: ['chantier', 'client', 'atelier', 'magasin', 'bureau'],
    gravite: 4, probabilite: 2,
    mesures: [epc('Extincteurs adaptés et vérifiés'), epc('Détection et alarme incendie'), orga('Permis de feu'), orga("Exercice d'évacuation"), orga('Personnel formé à la manipulation des extincteurs')],
    actions: ['Former du personnel à la manipulation des extincteurs', "Organiser un exercice d'évacuation", 'Systématiser le permis de feu'],
  },
  {
    id: 'bruit', famille: 'Ambiances physiques', danger: 'Bruit',
    situation: 'Travail avec ou près de machines bruyantes',
    dommage: 'Fatigue, acouphènes, surdité', lieux: ['chantier', 'client', 'atelier', 'exterieur', 'nettoyage'],
    gravite: 3, probabilite: 3,
    mesures: [epc('Machines insonorisées ou éloignées'), orga('Rotation des équipes'), orga('Mesure du bruit au poste'), epi('Bouchons moulés ou casque antibruit')],
    actions: ['Faire mesurer le niveau de bruit', 'Fournir des bouchons moulés'],
  },
  {
    id: 'vibrations', famille: 'Ambiances physiques', danger: 'Vibrations',
    situation: 'Marteau-piqueur, burineur, tondeuse, engin de chantier',
    dommage: 'Troubles des mains et des bras, mal de dos', lieux: ['chantier', 'exterieur', 'atelier'],
    gravite: 2, probabilite: 3,
    mesures: [epc('Outils antivibratiles'), orga("Limitation de la durée d'utilisation"), orga('Entretien des outils'), epi('Gants adaptés')],
    actions: ['Choisir des outils peu vibrants au prochain achat', "Limiter et noter le temps d'utilisation"],
  },
  {
    id: 'meteo', famille: 'Ambiances physiques', danger: 'Chaleur, froid et intempéries',
    situation: 'Travail en extérieur par forte chaleur, froid, vent ou orage',
    dommage: 'Coup de chaleur, malaise, hypothermie', lieux: ['chantier', 'exterieur', 'client'],
    gravite: 4, probabilite: 2,
    mesures: [epc("Zone d'ombre ou abri"), orga('Horaires aménagés en cas de forte chaleur'), orga('Eau fraîche à disposition'), orga('Arrêt du travail en cas de vent fort ou orage'), epi('Vêtements adaptés et couvre-chef')],
    actions: ['Écrire une consigne canicule', "Équiper les équipes de glacières et d'abris"],
  },
  {
    id: 'route', famille: 'Circulation / Déplacements', danger: 'Accident de la route',
    situation: 'Trajets entre les sites, livraison, conduite avec chargement',
    dommage: 'Blessures graves, décès', lieux: ['route'],
    gravite: 4, probabilite: 2,
    mesures: [epc("Véhicules équipés d'aides à la conduite"), epc('Chargement arrimé et cloison de séparation'), orga('Entretien suivi des véhicules'), orga('Téléphone interdit au volant'), orga('Vérification des permis de conduire'), epi('Gilet haute visibilité dans le véhicule')],
    actions: ['Écrire une charte du conducteur', 'Mettre en place un suivi des véhicules', 'Organiser les tournées pour éviter la précipitation'],
  },
  {
    id: 'fatigue-route', famille: 'Circulation / Déplacements', danger: 'Fatigue au volant',
    situation: 'Longs trajets, départs tôt ou retours tardifs',
    dommage: 'Endormissement, accident', lieux: ['route'],
    gravite: 4, probabilite: 2,
    mesures: [orga('Pause toutes les deux heures'), orga('Hébergement pour les chantiers éloignés'), epc('Véhicules avec alerte de fatigue')],
    actions: ['Fixer une durée maximale de travail et de trajet cumulés'],
  },
  {
    id: 'engins', famille: 'Circulation / Déplacements', danger: 'Collision avec un engin ou un véhicule',
    situation: 'Piétons et engins dans la même zone',
    dommage: 'Écrasement, décès', lieux: ['chantier', 'magasin', 'exterieur', 'client'],
    gravite: 4, probabilite: 2,
    mesures: [epc('Allées piétons et engins séparées'), epc('Avertisseur de recul'), orga('Plan de circulation'), orga('CACES et autorisation de conduite'), epi('Vêtements haute visibilité')],
    actions: ['Tracer un plan de circulation', 'Matérialiser les allées piétons'],
  },
  {
    id: 'coactivite', famille: 'Co-activité', danger: "Travail avec d'autres entreprises",
    situation: 'Plusieurs entreprises interviennent en même temps',
    dommage: "Accident causé par l'activité d'une autre entreprise", lieux: ['chantier', 'client', 'nettoyage'],
    gravite: 3, probabilite: 3,
    mesures: [orga('Plan de prévention ou PPSPS'), orga('Accueil sécurité sur le site'), orga('Réunions de coordination'), epc('Balisage des zones')],
    actions: ['Exiger un plan de prévention avant chaque intervention', "Créer une fiche d'accueil sécurité"],
  },
  {
    id: 'confine', famille: 'Autre', danger: 'Travail en espace confiné',
    situation: 'Intervention en cuve, regard, fosse ou galerie',
    dommage: 'Asphyxie, intoxication, décès', lieux: ['chantier', 'client', 'nettoyage'], metiers: ['btp', 'maintenance', 'soudure', 'nettoyage', 'electricite'],
    gravite: 4, probabilite: 2,
    mesures: [epc('Ventilation et contrôle de l’atmosphère'), orga('Permis de pénétrer'), orga("Surveillant à l'extérieur"), orga('Formation espace confiné'), epi('Détecteur de gaz et harnais')],
    actions: ['Former les équipes au travail en espace confiné', 'Acheter un détecteur multigaz'],
  },
  {
    id: 'ensevelissement', famille: 'Autre', danger: 'Ensevelissement en tranchée',
    situation: 'Travail en fouille ou en tranchée',
    dommage: 'Asphyxie, écrasement, décès', lieux: ['chantier'], metiers: ['btp'],
    gravite: 4, probabilite: 2,
    mesures: [epc('Blindage de la tranchée'), epc('Talutage'), orga('Repérage des réseaux enterrés'), orga('Contrôle quotidien de la fouille'), epi('Casque de protection')],
    actions: ['Louer ou acheter un blindage adapté', 'Former les équipes au risque réseaux (AIPR)'],
  },
  {
    id: 'haute-pression', famille: 'Risques mécaniques', danger: 'Jet haute pression',
    situation: 'Nettoyage au nettoyeur haute pression',
    dommage: 'Plaies profondes, projections dans les yeux', lieux: ['nettoyage'],
    gravite: 3, probabilite: 3,
    mesures: [epc("Lance avec arrêt automatique"), orga('Balisage de la zone'), orga('Formation à la haute pression'), epi('Visière, bottes et vêtement renforcé')],
    actions: ['Former les opérateurs à la haute pression', 'Contrôler les flexibles et raccords'],
  },
  {
    id: 'biologique', famille: 'Risques biologiques', danger: 'Contact avec des agents infectieux',
    situation: 'Déchets, eaux usées, sanitaires, piqûres ou morsures',
    dommage: 'Infection, leptospirose, tétanos', lieux: ['nettoyage', 'exterieur'],
    gravite: 3, probabilite: 2,
    mesures: [epc('Point de lavage des mains'), orga('Vaccinations proposées après avis médical'), orga("Consigne en cas de piqûre ou de coupure"), epi('Gants étanches et bottes')],
    actions: ['Voir avec la médecine du travail les vaccinations utiles', 'Fournir un kit d’hygiène par véhicule'],
  },
  {
    id: 'elagage', famille: 'Chutes de hauteur', danger: 'Élagage et abattage',
    situation: 'Travail dans les arbres, tronçonneuse, chute de branches',
    dommage: 'Coupures graves, écrasement, décès', lieux: ['exterieur'], metiers: ['espaces-verts'],
    gravite: 4, probabilite: 3,
    mesures: [epc('Nacelle'), epc('Périmètre de sécurité balisé'), orga('Certificat de spécialisation élagage'), orga('Travail interdit seul'), epi('Pantalon anticoupure, casque et harnais')],
    actions: ['Former et recycler les élagueurs', 'Privilégier la nacelle à la grimpe'],
  },
  {
    id: 'ecran', famille: 'Risques ergonomiques', danger: 'Travail prolongé sur écran',
    situation: 'Poste assis devant un écran une grande partie de la journée',
    dommage: 'Douleurs au dos et au cou, fatigue visuelle', lieux: ['bureau'],
    gravite: 2, probabilite: 3,
    mesures: [epc('Siège réglable et écran à hauteur des yeux'), epc('Éclairage sans reflet'), orga('Pauses régulières')],
    actions: ['Régler chaque poste avec le salarié', 'Acheter des supports d’écran'],
  },
  {
    id: 'tms', famille: 'Risques ergonomiques', danger: 'Gestes répétitifs et postures pénibles',
    situation: 'Travail à genoux, bras levés ou gestes répétés',
    dommage: 'Tendinites, troubles musculosquelettiques', lieux: ['chantier', 'client', 'atelier', 'nettoyage', 'exterieur', 'magasin'],
    gravite: 2, probabilite: 3,
    mesures: [epc('Établi ou support à bonne hauteur'), epc('Outils ergonomiques'), orga('Rotation des tâches'), orga('Pauses et échauffement'), epi('Genouillères')],
    actions: ['Observer les postes avec les salariés et les adapter', 'Fournir des genouillères'],
  },
  {
    id: 'stress', famille: 'Risques psychosociaux', danger: 'Stress et surcharge de travail',
    situation: 'Délais serrés, imprévus, manque de reconnaissance, conflits',
    dommage: 'Épuisement, dépression, erreurs', lieux: ['bureau', 'chantier', 'client', 'atelier', 'magasin', 'nettoyage'],
    gravite: 3, probabilite: 2,
    mesures: [orga('Points réguliers avec chaque salarié'), orga('Planning connu à l’avance'), orga('Droit à la déconnexion'), orga('Personne à contacter en cas de difficulté')],
    actions: ['Organiser un entretien individuel sur la charge de travail', 'Désigner une personne à contacter en cas de difficulté'],
  },
  {
    id: 'isole', famille: 'Autre', danger: 'Travail isolé',
    situation: 'Salarié seul, hors de vue et de portée de voix',
    dommage: "Retard des secours, aggravation d'un accident", lieux: ['client', 'magasin', 'nettoyage', 'exterieur', 'route', 'atelier'],
    gravite: 4, probabilite: 2,
    mesures: [epc("Dispositif d'alerte du travailleur isolé"), orga('Appel de contrôle à heure fixe'), orga('Tâches dangereuses interdites seul'), orga('Téléphone chargé et numéros d’urgence')],
    actions: ["Équiper les salariés isolés d'un dispositif d'alerte", 'Lister les tâches interdites seul'],
  },
  {
    id: 'agression', famille: 'Risques psychosociaux', danger: 'Agression verbale ou physique',
    situation: 'Contact avec des clients ou du public',
    dommage: 'Choc psychologique, blessures', lieux: ['client', 'bureau', 'route', 'nettoyage'],
    gravite: 2, probabilite: 2,
    mesures: [orga('Consigne de retrait en cas de tension'), orga('Signalement de chaque incident'), epc("Accueil aménagé")],
    actions: ['Former les équipes à la gestion des conflits', 'Créer une fiche de signalement'],
  },
];

const PAR_ID = new Map(RISQUES.map((r) => [r.id, r]));

export function getModele(id: string | undefined): RisqueModele | undefined {
  return id ? PAR_ID.get(id) : undefined;
}

/** Risques à proposer pour un lieu et un métier, du plus grave au moins grave. */
export function risquesPour(lieu: LieuId, metier: MetierId | null): RisqueModele[] {
  return RISQUES
    .filter((r) => r.lieux.includes(lieu) && (!r.metiers || (metier !== null && r.metiers.includes(metier))))
    .sort((a, b) => b.gravite * b.probabilite - a.gravite * a.probabilite);
}
