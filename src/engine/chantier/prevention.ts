// Plan de prévention : articles R4511-1 et suivants du Code du travail.
// Contenu vérifié le 29/12/2026 sur les pages « Entreprises extérieures » de l'INRS et sur l'arrêté du 19 mars 1993
// (version consolidée au 07/09/2018). À faire relire par une personne compétente avant toute commercialisation.
import type { EntrepriseExterieure, Interference, MesurePrevue, Par, PreventionDoc } from '../../types/chantier';
import type { MetierId } from '../../types/duerp';
import { aujourdhui } from '../duerp/duerp';
import { base, risquesDuMetier, type Profil } from './commun';

export const SEUIL_HEURES = 400;

/** Arrêté du 19 mars 1993, article 1 : l'ordre et la numérotation sont ceux du texte. */
export const TRAVAUX_DANGEREUX = [
  'Travaux exposant à des rayonnements ionisants',
  'Travaux exposant à des substances explosives, comburantes, inflammables, toxiques, nocives, cancérogènes, mutagènes ou toxiques pour la reproduction',
  'Travaux exposant à des agents biologiques pathogènes',
  "Travaux sur une installation classée faisant l'objet d'un plan d'opération interne",
  'Maintenance sur des équipements soumis à vérification périodique, autres que les appareils et accessoires de levage, sur des véhicules à benne ou cabine basculante et sur des machines à cylindre',
  'Travaux de transformation sur les ascenseurs, monte-charge, escaliers mécaniques, trottoirs roulants et parcages automatiques',
  'Maintenance sur installations à très haute ou très basse température',
  'Travaux avec ponts roulants, grues ou transtockeurs',
  "Travaux avec treuils ou appareils assimilés mus à la main, installés temporairement au-dessus d'une zone de travail ou de circulation",
  'Travaux exposant au contact avec des pièces nues sous tension supérieure à la très basse tension',
  "Travaux avec des équipements dont l'utilisation est réservée à des personnes désignées (article R4323-17)",
  'Travaux du bâtiment et des travaux publics exposant à une chute de hauteur de plus de 3 mètres',
  'Travaux exposant à un bruit quotidien supérieur à 90 dB(A) ou à une crête supérieure à 140 dB',
  'Travaux exposant à des risques de noyade',
  "Travaux exposant à un risque d'ensevelissement",
  "Montage et démontage d'éléments préfabriqués lourds",
  'Travaux de démolition',
  'Travaux dans ou sur des cuves et accumulateurs de matière, ou en atmosphère confinée',
  'Travaux en milieu hyperbare',
  "Travaux avec un appareil à laser d'une classe supérieure à 3A",
  'Travaux de soudage oxyacétylénique exigeant un permis de feu',
];

export const INSPECTION = [
  "Le secteur d'intervention est délimité",
  'Les zones dangereuses de ce secteur sont matérialisées',
  'Les voies de circulation des personnes, véhicules et engins sont indiquées',
  "Les accès aux sanitaires, vestiaires et lieux de repas sont définis",
  "Les installations et le matériel mis à disposition ont été vus ensemble",
  "Les consignes de sécurité du site ont été remises aux entreprises extérieures",
  'Les travaux, le matériel et les modes opératoires ont été décrits par chaque entreprise',
  'Toutes les entreprises, sous-traitants compris, étaient présentes',
];

export const PAR_LABELS: Record<Par, string> = { EU: 'Entreprise utilisatrice', EE: 'Entreprise extérieure', tous: 'Toutes les entreprises' };

interface InterferenceModele { id: string; danger: string; origine: string; /** Toujours proposé, ou seulement si le métier est exposé à ces risques. */ risques?: string[]; mesures: MesurePrevue[] }
const eu = (label: string): MesurePrevue => ({ label, par: 'EU' });
const ee = (label: string): MesurePrevue => ({ label, par: 'EE' });
const tous = (label: string): MesurePrevue => ({ label, par: 'tous' });

export const INTERFERENCES: InterferenceModele[] = [
  { id: 'circulation', danger: 'Collision entre piétons, véhicules et engins', origine: 'Circulation du site et livraisons du chantier', mesures: [eu('Remettre le plan de circulation'), eu('Prévenir les conducteurs du site de la présence du chantier'), ee('Baliser la zone et respecter les accès définis'), tous('Porter un vêtement haute visibilité')] },
  { id: 'activite', danger: "Activité du site qui continue pendant les travaux", origine: 'Machines en marche, salariés et public à proximité', mesures: [eu('Arrêter ou éloigner les activités proches pendant les phases dangereuses'), eu('Informer les salariés du site des travaux et des zones interdites'), ee('Isoler la zone par un balisage physique'), tous('Convenir des horaires des phases dangereuses')] },
  { id: 'coactivite', danger: 'Travaux simultanés ou superposés entre entreprises', origine: 'Plusieurs entreprises dans la même zone', mesures: [eu('Établir un planning commun et le tenir à jour'), tous('Interdire les travaux superposés, ou poser une protection entre les niveaux'), tous('Faire un point de coordination régulier'), ee("Signaler tout changement de méthode ou d'effectif")] },
  { id: 'energies', danger: "Remise en service imprévue d'une énergie", origine: 'Installations électriques, hydrauliques, pneumatiques ou gaz du site', mesures: [eu('Consigner les énergies et remettre une attestation de consignation'), ee("Vérifier l'absence d'énergie avant de commencer"), ee('Poser son propre cadenas'), tous("Déconsigner seulement après accord écrit de toutes les parties")] },
  { id: 'electrique', danger: 'Contact électrique', origine: 'Installations électriques proches de la zone de travail', mesures: [eu('Signaler les installations sous tension et ouvrir les accès nécessaires'), ee('Intervenir avec du personnel habilité'), ee("Utiliser du matériel vérifié, protégé par un dispositif différentiel 30 mA"), eu("Mettre hors tension les parties voisines quand c'est possible")] },
  { id: 'incendie', danger: 'Incendie ou explosion', origine: 'Travaux par point chaud près de matières inflammables', mesures: [eu('Délivrer un permis de feu pour chaque point chaud'), eu('Retirer ou protéger les matières combustibles'), ee('Garder un extincteur adapté à portée'), ee('Surveiller la zone après les travaux, pendant la durée fixée par le permis'), eu('Rétablir la détection incendie après chaque neutralisation')] },
  { id: 'hauteur', danger: "Chute de personnes ou d'objets", origine: 'Travaux en hauteur au-dessus de zones utilisées', risques: ['hauteur', 'chute-objet'], mesures: [ee('Utiliser un échafaudage, une nacelle ou une plateforme vérifiés'), ee('Attacher les outils et baliser la zone au sol'), eu("Interdire l'accès sous la zone de travail"), eu('Signaler les toitures et planchers fragiles')] },
  { id: 'levage', danger: 'Chute de charge pendant un levage', origine: 'Levage au-dessus ou à proximité du personnel du site', risques: ['levage'], mesures: [ee('Utiliser des appareils et accessoires vérifiés, conduits par une personne autorisée'), ee('Baliser la zone de levage'), eu('Donner les charges admissibles au sol et sur les structures'), tous('Interdire tout passage sous la charge')] },
  { id: 'chimique', danger: 'Exposition à des produits dangereux', origine: 'Produits du site ou apportés par le chantier', mesures: [eu('Communiquer les fiches de sécurité des produits présents'), ee('Communiquer les fiches de sécurité des produits apportés'), ee('Ventiler la zone et stocker les produits sur rétention'), tous('Porter les protections prévues par les fiches')] },
  { id: 'poussieres', danger: 'Poussières et fumées', origine: 'Perçage, découpe, ponçage ou soudage', risques: ['poussieres', 'fumees'], mesures: [ee('Capter à la source avec une aspiration'), ee('Isoler la zone et protéger les bouches de ventilation'), eu('Adapter la ventilation du site pendant les travaux')] },
  { id: 'amiante', danger: "Présence possible d'amiante", origine: 'Bâtiment ou équipement ancien', risques: ['amiante'], mesures: [eu('Fournir les dossiers techniques ou le repérage amiante avant les travaux'), ee("Ne pas percer ni démonter un matériau non repéré"), ee('Intervenir avec du personnel formé et un mode opératoire'), tous('Arrêter les travaux en cas de découverte')] },
  { id: 'bruit', danger: 'Bruit', origine: 'Machines du site ou outils du chantier', mesures: [tous('Porter des protections auditives dans les zones signalées'), ee('Regrouper les travaux bruyants aux horaires convenus'), eu('Signaler les zones bruyantes')] },
  { id: 'confine', danger: 'Asphyxie ou intoxication en espace confiné', origine: 'Cuves, fosses, regards ou galeries du site', risques: ['confine'], mesures: [eu('Vider, isoler et ventiler la capacité'), eu('Délivrer un permis de pénétrer'), ee("Contrôler l'atmosphère avant et pendant l'intervention"), ee("Garder un surveillant dehors en permanence"), tous("Prévoir le sauvetage sans entrer dans l'espace")] },
  { id: 'fouille', danger: 'Ensevelissement ou réseau enterré touché', origine: 'Terrassement sur le site', risques: ['ensevelissement'], mesures: [eu('Fournir les plans des réseaux enterrés'), ee('Blinder ou taluter la fouille'), ee('Protéger les bords et baliser'), ee('Contrôler la fouille chaque jour')] },
  { id: 'isole', danger: 'Travail isolé ou hors horaires', origine: 'Intervention de nuit, le week-end ou dans une zone peu fréquentée', risques: ['isole'], mesures: [eu("Désigner un contact joignable pendant toute l'intervention"), ee("Interdire de travailler seul sur les tâches dangereuses"), ee("Équiper les intervenants d'un moyen d'alerte"), eu("Laisser l'éclairage et les accès de secours disponibles")] },
  { id: 'dechets', danger: "Pollution et déchets", origine: 'Déchets de chantier, produits et eaux de lavage', mesures: [eu('Indiquer les zones de stockage et les filières de déchets'), ee('Trier et évacuer ses déchets, avec les bordereaux nécessaires'), ee('Garder un kit absorbant à disposition'), tous("Ne rien verser dans les réseaux d'eau"), tous('Signaler immédiatement tout déversement')] },
];

export function interferencesPour(metier: MetierId | null): InterferenceModele[] {
  const siens = new Set(risquesDuMetier(metier).map((r) => r.id));
  return INTERFERENCES.filter((i) => !i.risques || i.risques.some((r) => siens.has(r)));
}
export const nouvelleInterference = (danger: string, modele?: InterferenceModele): Interference => ({
  id: crypto.randomUUID(), modeleId: modele?.id, danger, phase: '', mesures: modele ? [...modele.mesures] : [],
});

export const MATERIEL = [
  'Le matériel apporté est adapté aux travaux et aux lieux',
  'Les vérifications périodiques sont à jour et les rapports disponibles',
  'Chaque entreprise entretient son propre matériel et retire ce qui est défectueux',
  "Le matériel prêté par le site fait l'objet d'un accord écrit et d'un contrôle avant usage",
  'Les raccordements électriques et fluides se font aux points indiqués par le site',
];
export const INSTRUCTIONS = [
  "Chaque intervenant suit l'accueil sécurité du site avant de commencer",
  'Le plan de prévention est présenté et expliqué à tous les intervenants',
  'Les zones, accès et consignes du site sont respectés',
  'Les équipements de protection prévus sont portés',
  'Le travail est arrêté et signalé si les conditions changent',
  'Tout nouvel intervenant est annoncé et informé avant son arrivée',
];
export const MOYENS = ['Trousse de secours sur le chantier', 'Défibrillateur sur le site', 'Infirmerie du site', 'Extincteurs adaptés à portée', "Douche ou rince-œil", "Accès des secours dégagé et personne chargée de les guider"];

export function nouvelleExterieure(): EntrepriseExterieure {
  return { id: crypto.randomUUID(), nom: '', representant: '', telephone: '', travaux: '', effectif: '', arrivee: '', duree: '', chef: '', qualification: '', sousTraitantDe: '', suiviRenforce: '' };
}

export function nouveauPlan(p: Profil): PreventionDoc {
  return {
    ...base(p), role: 'EE',
    utilisatrice: { nom: '', adresse: '', representant: '', telephone: '', referent: '' },
    exterieures: [{ ...nouvelleExterieure(), nom: p.entreprise, representant: p.responsable }],
    operation: '', lieu: '', debut: '', fin: '', heures: '', horaires: '', dangereux: [],
    inspectionDate: '', inspectionPresents: '', inspection: [], amiante: '', locaux: '', entretienLocaux: '',
    interferences: [], materiel: [], instructions: [], commandement: '', alerte: '', secouristes: '', rassemblement: '', moyens: [],
    version: 1, date: aujourdhui(),
  };
}

/** Le nom de l'entreprise qui remplit le plan suit son rôle. */
export const nomPropre = (d: Pick<PreventionDoc, 'role' | 'utilisatrice' | 'exterieures'>) => (d.role === 'EU' ? d.utilisatrice.nom : d.exterieures[0]?.nom ?? '');

export function changerRole(d: PreventionDoc, role: PreventionDoc['role']): Partial<PreventionDoc> {
  if (role === d.role) return {};
  const [premiere, ...autres] = d.exterieures;
  const moi = d.role === 'EE' ? { nom: premiere?.nom ?? '', representant: premiere?.representant ?? '', telephone: premiere?.telephone ?? '' } : { nom: d.utilisatrice.nom, representant: d.utilisatrice.representant, telephone: d.utilisatrice.telephone };
  const lui = d.role === 'EE' ? { nom: d.utilisatrice.nom, representant: d.utilisatrice.representant, telephone: d.utilisatrice.telephone } : { nom: premiere?.nom ?? '', representant: premiere?.representant ?? '', telephone: premiere?.telephone ?? '' };
  const [chezEU, chezEE] = role === 'EU' ? [moi, lui] : [lui, moi];
  return { role, utilisatrice: { ...d.utilisatrice, ...chezEU }, exterieures: [{ ...(premiere ?? nouvelleExterieure()), ...chezEE }, ...autres] };
}

/** Pourquoi le plan doit être écrit ; vide si la loi ne l'impose pas. */
export function raisonsEcrit(d: PreventionDoc): string[] {
  return [
    Number(d.heures) >= SEUIL_HEURES ? `${d.heures} heures prévues, soit au moins ${SEUIL_HEURES} heures sur douze mois au plus` : '',
    d.dangereux.length ? `${d.dangereux.length > 1 ? 'travaux inscrits' : 'travail inscrit'} sur la liste des travaux dangereux` : '',
  ].filter(Boolean);
}

export function manquesPrevention(d: PreventionDoc): string[] {
  const u = d.utilisatrice;
  const ext = d.exterieures.find((e) => !e.nom.trim() || !e.representant.trim() || !e.travaux.trim() || !e.effectif || !e.arrivee || !e.duree.trim() || !e.chef.trim() || !e.qualification.trim());
  const inter = d.interferences.find((i) => !i.phase.trim() || !i.mesures.length);
  return [
    !d.metier ? "Indiquez le métier de l'intervention." : !u.nom.trim() || !u.representant.trim() ? "Complétez le nom et le représentant de l'entreprise utilisatrice."
      : !d.exterieures.length ? 'Ajoutez au moins une entreprise extérieure.' : ext ? `Complétez la fiche de « ${ext.nom || "l'entreprise extérieure"} ».` : '',
    !d.operation.trim() || !d.lieu.trim() ? "Décrivez l'opération et son lieu." : !d.debut || !d.fin ? 'Indiquez les dates.' : d.fin < d.debut ? 'La fin est avant le début.' : !(Number(d.heures) > 0) ? "Indiquez le nombre d'heures prévu, toutes entreprises confondues." : '',
    !d.inspectionDate ? "Indiquez la date de l'inspection commune." : d.debut && d.inspectionDate > d.debut ? "L'inspection commune doit avoir lieu avant le début des travaux." : !d.inspectionPresents.trim() ? 'Indiquez qui était présent.'
      : !d.inspection.length ? 'Cochez ce qui a été vu ensemble.' : !d.amiante ? "Répondez à la question sur l'amiante." : !d.entretienLocaux.trim() ? "Indiquez qui entretient les locaux mis à disposition." : '',
    !d.interferences.length ? 'Choisissez au moins un risque.' : inter ? `Complétez « ${inter.danger} » : la phase et au moins une mesure.` : !d.materiel.length ? 'Cochez au moins un point sur le matériel.' : !d.instructions.length ? 'Cochez au moins une instruction.' : '',
    !d.alerte.trim() ? 'Indiquez comment alerter les secours sur ce site.' : !d.secouristes.trim() ? 'Indiquez les secouristes.' : !d.rassemblement.trim() ? 'Indiquez le point de rassemblement.' : !d.moyens.length ? 'Cochez au moins un moyen de secours.' : !d.commandement.trim() ? 'Indiquez qui dirige et coordonne.' : '',
    '',
  ];
}

export function conseilsPrevention(d: PreventionDoc): string[] {
  const nonVus = INSPECTION.filter((i) => !d.inspection.includes(i)).length;
  const sansSuivi = d.exterieures.filter((e) => !e.suiviRenforce.trim());
  return [
    d.amiante === 'a-fournir' ? "Les documents amiante manquent. L'entreprise utilisatrice doit les fournir avant les travaux." : '',
    nonVus ? `Inspection commune : ${nonVus} point${nonVus > 1 ? 's' : ''} non coché${nonVus > 1 ? 's' : ''}. Voyez-les avant de commencer.` : '',
    sansSuivi.length ? `Postes à suivi médical renforcé non précisés pour : ${sansSuivi.map((e) => e.nom).join(', ')}. Écrivez « aucun » s'il n'y en a pas.` : '',
  ].filter(Boolean);
}
