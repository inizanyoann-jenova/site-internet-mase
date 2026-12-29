// Contenu pédagogique du pack : consignes, questions d'échange et contrôle des connaissances.
// À faire relire par une personne compétente en prévention avant toute commercialisation.
import type { Domaine } from '../../types/chantier';
import type { MetierId } from '../../types/duerp';
import { getModele } from '../duerp/library';
import { risquesDuMetier } from './commun';

export interface Quiz { question: string; bonne: string; fausses: [string, string]; pourquoi: string }
export interface Fiche {
  id: string;
  titre: string;
  domaine: Domaine;
  enjeu: string;
  points: string[];
  questions: string[];
  quiz: Quiz;
}

const q = (question: string, bonne: string, f1: string, f2: string, pourquoi: string): Quiz => ({ question, bonne, fausses: [f1, f2], pourquoi });

/** Complète les risques de la bibliothèque du Document Unique ; mêmes identifiants. */
const PAR_RISQUE: Record<string, { domaine?: Domaine; points: string[]; questions: string[]; quiz: Quiz }> = {
  hauteur: {
    points: ["Je travaille depuis un échafaudage, une nacelle ou une plateforme. L'échelle sert à accéder, pas à travailler.", "Je vérifie les garde-corps et les planchers avant de monter.", "J'utilise le harnais seulement si j'y suis formé, avec un point d'ancrage défini.", "Je ne retire jamais une protection sans accord et sans solution de remplacement."],
    questions: ['Où travaille-t-on en hauteur cette semaine, et avec quel matériel ?', "Que fait-on si le garde-corps gêne le travail ?"],
    quiz: q('Un garde-corps gêne la pose. Que faites-vous ?', "J'arrête et je préviens mon responsable pour trouver une autre protection", 'Je le retire le temps de la pose', 'Je continue en faisant attention', 'Une protection collective ne se retire jamais sans solution de remplacement décidée avec le responsable.'),
  },
  'plain-pied': {
    points: ['Je garde les passages dégagés, même pour cinq minutes.', 'Je fais passer les câbles en hauteur ou le long des murs.', 'Je nettoie ou je balise tout de suite un sol mouillé ou gras.', 'Je porte des chaussures fermées et adaptées, lacets attachés.'],
    questions: ['Quel est le passage le plus encombré en ce moment ?', "Qui a déjà trébuché ici, et sur quoi ?"],
    quiz: q("Vous voyez une flaque d'huile dans un passage. Que faites-vous ?", 'Je la nettoie ou je la balise tout de suite', 'Je la contourne', "J'en parle à la fin de la journée", "Le suivant ne la verra peut-être pas. On supprime le danger ou on le signale immédiatement."),
  },
  manutention: {
    domaine: 'sante',
    points: ["J'utilise le diable, le transpalette ou le palan dès que c'est possible.", 'Je porte à deux les charges lourdes ou encombrantes.', 'Je garde le dos droit, la charge près du corps, et je pousse sur les jambes.', 'Je repère le trajet et je le dégage avant de soulever.'],
    questions: ['Quelle charge vous fait le plus mal au dos ?', 'Quelle aide à la manutention nous manque ?'],
    quiz: q('Vous devez déplacer une charge lourde. Que faites-vous en premier ?', 'Je cherche une aide mécanique ou un collègue', 'Je la soulève vite pour ne pas forcer longtemps', 'Je la porte sur une épaule', "On évite d'abord de porter. Le bon geste vient ensuite."),
  },
  electrique: {
    points: ["Je n'interviens que si je suis habilité pour cette opération.", "La consignation et la vérification d'absence de tension sont faites avant de toucher.", "Je n'utilise pas un câble ou un outil abîmé. Je le mets de côté et je le signale.", "Si un collègue est électrisé, je coupe le courant avant de le toucher."],
    questions: ['Qui est habilité dans l’équipe, et pour quoi ?', 'Où se trouve la coupure générale sur ce site ?'],
    quiz: q("Un collègue est en contact avec une pièce sous tension. Quel est le premier geste ?", 'Couper le courant sans toucher la personne', 'Le tirer par le bras', "Lui verser de l'eau", 'En le touchant, vous seriez électrisé à votre tour. On coupe, puis on alerte et on secourt.'),
  },
  machines: {
    points: ["Je vérifie que le carter et l'arrêt d'urgence fonctionnent avant d'utiliser la machine.", 'Je débranche ou je consigne avant de nettoyer, régler ou changer un accessoire.', "Je porte des lunettes. Pas de gants, de manches larges ni de bijoux près d'une pièce qui tourne.", "Je n'utilise pas une machine que je ne connais pas."],
    questions: ['Quel outil devrait être réparé ou remplacé ?', "Où est l'arrêt d'urgence de chaque machine ?"],
    quiz: q('Vous devez changer le disque de la meuleuse. Que faites-vous ?', "Je la débranche ou je retire la batterie d'abord", 'Je relâche simplement la gâchette', 'Je bloque le disque avec le pied', "Un démarrage involontaire suffit à blesser gravement. On supprime l'énergie avant de toucher."),
  },
  levage: {
    points: ['Je ne passe et je ne reste jamais sous une charge.', "Seule une personne formée et autorisée par l'employeur conduit l'appareil de levage.", 'Les élingues sont vérifiées, en bon état et adaptées au poids.', 'Une seule personne guide la manœuvre et la zone est balisée.'],
    questions: ['Qui guide les manœuvres aujourd’hui ?', "Où sont rangées les élingues, et qui les contrôle ?"],
    quiz: q('Une charge est suspendue au-dessus du passage. Que faites-vous ?', "J'attends ou je contourne la zone", 'Je passe vite dessous', 'Je passe si le grutier me voit', 'Une élingue peut lâcher sans prévenir. On ne passe jamais sous une charge.'),
  },
  'chute-objet': {
    points: ["Je porte le casque dès qu'on travaille au-dessus.", "J'attache mes outils quand je suis en hauteur.", 'Je balise la zone en dessous et je ne jette rien.', 'Je range les charges lourdes en bas des rayonnages.'],
    questions: ['Quelqu’un travaille-t-il au-dessus de nous aujourd’hui ?', 'Nos rayonnages sont-ils abîmés ou surchargés ?'],
    quiz: q("Avant de travailler en hauteur au-dessus d'un passage, que faut-il faire ?", 'Baliser la zone en dessous', 'Crier avant de poser un outil', 'Travailler plus vite', "Le balisage évite que quelqu'un se trouve sous la zone de chute."),
  },
  chimique: {
    domaine: 'sante',
    points: ["Je lis l'étiquette et la fiche de données de sécurité avant d'utiliser un produit.", 'Je ne transvase jamais un produit dans une bouteille alimentaire ou sans étiquette.', 'Je ne mélange pas les produits et je travaille dans un lieu aéré.', 'Je porte les gants et les lunettes prévus pour ce produit.'],
    questions: ['Quel produit utilise-t-on sans connaître ses dangers ?', 'Où sont rangées les fiches de sécurité ?'],
    quiz: q("Vous trouvez un bidon sans étiquette. Que faites-vous ?", "Je ne l'utilise pas et je le signale", "Je le sens pour savoir ce que c'est", "Je l'utilise en petite quantité", 'Un produit inconnu peut être toxique, même à respirer.'),
  },
  poussieres: {
    domaine: 'sante',
    points: ["Je branche l'aspiration sur l'outil, ou je travaille à l'humide.", "J'aspire au lieu de balayer à sec ou de souffler.", 'Je porte un masque FFP3 bien ajusté sur le visage.', "J'éloigne les collègues de la zone poussiéreuse."],
    questions: ['Quelle tâche fait le plus de poussière chez nous ?', "Nos outils ont-ils tous une aspiration qui marche ?"],
    quiz: q('Comment nettoyer la poussière de béton ?', "Avec un aspirateur adapté", 'Au balai, à sec', "À l'air comprimé", 'Balayer ou souffler remet en suspension la silice, qui abîme les poumons.'),
  },
  amiante: {
    domaine: 'sante',
    points: ["Je demande le repérage amiante avant de percer ou démonter dans un bâtiment ancien.", "Je ne perce pas, ne casse pas et ne ponce pas un matériau suspect.", "En cas de doute, j'arrête, je quitte la zone et je préviens.", 'Seules les personnes formées interviennent sur un matériau amianté.'],
    questions: ['Avons-nous le repérage amiante de ce bâtiment ?', "Quels matériaux d'ici peuvent contenir de l'amiante ?"],
    quiz: q("Vous découvrez un matériau qui pourrait contenir de l'amiante. Que faites-vous ?", "J'arrête, je quitte la zone et je préviens", 'Je continue avec un masque en papier', 'Je casse un morceau pour regarder', "Les fibres sont invisibles et provoquent des cancers. On n'y touche pas sans repérage ni formation."),
  },
  fumees: {
    domaine: 'sante',
    points: ["Je mets en marche l'aspiration avant de souder et je la place près du point de soudage.", 'Je garde la tête hors des fumées.', 'Je porte la cagoule ventilée ou la protection prévue.', "Je dégraisse et j'enlève la peinture avant de souder."],
    questions: ["L'aspiration est-elle bien placée à chaque poste ?", 'Où soude-t-on sans aspiration ?'],
    quiz: q("Où placer l'aspiration pour souder ?", 'Au plus près du point de soudage', 'Au plafond', 'Dans le dos du soudeur', 'On capte les fumées à leur source, avant qu’elles passent devant le visage.'),
  },
  incendie: {
    points: ['Pas de travail par point chaud sans permis de feu.', "J'éloigne ou je protège ce qui peut brûler, et je garde un extincteur à portée.", 'Je surveille la zone après la fin du travail, pendant la durée fixée par le permis.', "Je ne bloque jamais une issue ou un extincteur."],
    questions: ['Où sont les extincteurs et les issues les plus proches ?', 'Quel est le point de rassemblement ?'],
    quiz: q('Vous devez meuler près de cartons. Que faut-il avant de commencer ?', 'Un permis de feu, des cartons éloignés et un extincteur à portée', "Un seau d'eau à la fin du travail", 'Rien si cela dure cinq minutes', 'Une étincelle peut couver longtemps avant de prendre feu.'),
  },
  bruit: {
    domaine: 'sante',
    points: ["Je porte mes protections auditives pendant toute l'exposition, pas seulement par moments.", "J'éloigne ou j'isole la machine bruyante quand c'est possible.", "Si je dois crier pour être entendu à un mètre, c'est trop bruyant."],
    questions: ['Quel est le moment le plus bruyant de la journée ?', 'Nos protections auditives sont-elles confortables ?'],
    quiz: q('Quand retirer ses bouchons dans une zone bruyante ?', "Une fois sorti de la zone", 'Pour parler à un collègue', 'Quand on est habitué au bruit', "La perte d'audition est définitive, et quelques minutes sans protection réduisent beaucoup son effet."),
  },
  vibrations: {
    domaine: 'sante',
    points: ['Je choisis l’outil le moins vibrant et bien entretenu.', "J'alterne les tâches pour limiter la durée d'exposition.", 'Je garde les mains au chaud et je ne serre pas trop fort.', "Je signale des fourmillements ou des doigts qui blanchissent."],
    questions: ['Quel outil vous engourdit les mains ?', 'Comment peut-on se relayer ?'],
    quiz: q('Vos doigts blanchissent après avoir utilisé un perforateur. Que faites-vous ?', "Je le signale et j'en parle à la médecine du travail", "J'attends que cela passe", 'Je serre plus fort la poignée', "C'est un signe connu de maladie liée aux vibrations. Pris tôt, il peut être limité."),
  },
  meteo: {
    domaine: 'sante',
    points: ["Je bois de l'eau régulièrement, sans attendre la soif, et je fais des pauses à l'ombre.", 'Je place les travaux pénibles aux heures les plus fraîches.', "J'arrête le travail en hauteur et le levage en cas de vent fort ou d'orage.", 'Je surveille mes collègues : propos confus ou malaise, j’appelle le 15.'],
    questions: ['Avons-nous assez d’eau et un endroit à l’ombre ?', 'Qui décide d’arrêter le chantier en cas de vent ou d’orage ?'],
    quiz: q('Par forte chaleur, un collègue a chaud, tient des propos confus et titube. Que faites-vous ?', "J'appelle le 15, je le mets à l'ombre et je le rafraîchis", 'Je le laisse se reposer seul', 'Je lui propose de finir plus tôt demain', 'Ce sont les signes d’un coup de chaleur. C’est une urgence qui peut être mortelle.'),
  },
  route: {
    points: ['Je ne touche pas au téléphone en conduisant, même avec un kit mains libres.', "J'attache le chargement et ma ceinture, même pour un petit trajet.", 'Je contrôle les pneus, les feux et les niveaux.', 'Je pars à l’heure plutôt que de rattraper le retard sur la route.'],
    questions: ['Quels trajets sont trop serrés dans le planning ?', 'Dans quel état sont nos véhicules ?'],
    quiz: q('Votre responsable vous appelle pendant que vous conduisez. Que faites-vous ?', 'Je rappelle une fois arrêté dans un endroit sûr', 'Je réponds vite', 'Je lis le message au feu rouge', "Téléphoner détourne l'attention de la route, y compris avec les mains libres."),
  },
  'fatigue-route': {
    points: ['Je fais une pause au moins toutes les deux heures.', "Je m'arrête dès les premiers bâillements ou les yeux qui piquent.", "Je préviens si le trajet et la journée de travail sont trop longs."],
    questions: ['Qui a déjà lutté contre le sommeil au volant ?', 'Pour quels chantiers faudrait-il dormir sur place ?'],
    quiz: q('Vous bâillez au volant et vos yeux piquent. Que faites-vous ?', 'Je m’arrête pour me reposer dès que possible', "J'ouvre la fenêtre et je continue", "J'accélère pour arriver plus vite", 'Ces signes annoncent l’endormissement. Seul un arrêt permet de récupérer.'),
  },
  engins: {
    points: ["J'utilise les passages piétons et je porte mon gilet haute visibilité.", "Je ne m'approche d'un engin qu'après avoir croisé le regard du conducteur.", 'Je ne passe jamais derrière un engin qui recule.', "Seules les personnes formées et autorisées par l'employeur conduisent."],
    questions: ['Où les piétons et les engins se croisent-ils ici ?', 'Quel angle mort est le plus dangereux ?'],
    quiz: q("Vous devez passer près d'un engin en marche. Que faites-vous ?", "J'attends que le conducteur m'ait vu et me fasse signe", 'Je passe derrière, plus vite', "Je passe, il a un avertisseur de recul", "Le conducteur a des angles morts. Tant qu'il ne vous a pas vu, vous êtes en danger."),
  },
  coactivite: {
    points: ["Je suis l'accueil sécurité du site avant de commencer.", "Je lis les mesures du plan de prévention ou du PPSPS qui me concernent.", "Je préviens les autres entreprises quand mon travail crée un danger pour elles.", "Je n'emprunte pas le matériel d'une autre entreprise sans accord."],
    questions: ['Quelles entreprises travaillent à côté de nous aujourd’hui ?', 'Que faisons-nous qui peut les blesser, et inversement ?'],
    quiz: q('Une autre entreprise travaille juste au-dessus de vous. Que faites-vous ?', 'Je préviens mon responsable pour décaler ou protéger les travaux', 'Je mets mon casque et je continue', 'Je leur demande de faire attention', 'Deux travaux superposés se coordonnent entre responsables avant de continuer.'),
  },
  confine: {
    points: ["Je n'entre jamais sans permis de pénétrer et sans contrôle de l'atmosphère.", "Une personne reste dehors en permanence et garde le contact.", 'Je garde le détecteur de gaz allumé sur moi et je sors dès l’alarme.', "Si un collègue tombe à l'intérieur, je n'entre pas. J'alerte les secours."],
    questions: ['Quels espaces confinés avons-nous sur nos chantiers ?', 'Comment sortirait-on quelqu’un sans entrer ?'],
    quiz: q('Un collègue perd connaissance dans une cuve. Que faites-vous ?', "Je n'entre pas, j'alerte les secours", "Je descends vite le chercher", "Je retiens ma respiration et j'y vais", "Beaucoup de victimes en espace confiné sont des sauveteurs improvisés. L'air qui a fait tomber le premier fera tomber le second."),
  },
  ensevelissement: {
    points: ['Je ne descends pas dans une fouille sans blindage ou talus prévu.', 'Je garde les déblais et les engins loin du bord.', "J'utilise l'échelle pour entrer et sortir.", "La fouille est contrôlée chaque jour et après la pluie."],
    questions: ['Quelle fouille est ouverte aujourd’hui, et qui l’a contrôlée ?', 'Où sont les réseaux enterrés ?'],
    quiz: q("On vous demande de descendre deux minutes dans une tranchée profonde sans blindage. Que faites-vous ?", 'Je refuse et je préviens mon responsable', 'Je descends vite', 'Je descends si le sol a l’air dur', 'Une paroi peut s’effondrer en une seconde, sans signe avant-coureur.'),
  },
  'haute-pression': {
    points: ['Je ne dirige jamais la lance vers une personne ou vers moi.', 'Je porte la visière, les bottes et le vêtement renforcé.', 'Je vérifie les flexibles et les raccords avant de démarrer.', "Toute piqûre par un jet est une urgence, même si la plaie semble petite."],
    questions: ['Dans quel état sont nos flexibles ?', 'Comment empêche-t-on les autres d’entrer dans la zone ?'],
    quiz: q('Le jet haute pression a piqué votre main. La plaie est minuscule. Que faites-vous ?', 'J’alerte et je consulte en urgence', 'Je mets un pansement', "J'attends de voir si cela gonfle", 'Le liquide injecté sous la peau peut faire perdre la main, même quand la plaie est petite.'),
  },
  biologique: {
    domaine: 'sante',
    points: ['Je porte des gants étanches et je couvre mes plaies.', "Je me lave les mains avant de manger, boire ou fumer.", "Je ramasse les objets piquants avec une pince, jamais à la main.", "En cas de piqûre ou de coupure, je lave, je désinfecte et je préviens tout de suite."],
    questions: ['Avons-nous de quoi nous laver les mains partout ?', 'Que fait-on si on trouve une seringue ?'],
    quiz: q('Vous trouvez une seringue par terre. Que faites-vous ?', 'Je la ramasse avec une pince et je la mets dans un récipient prévu', 'Je la ramasse avec mes gants de travail', "Je la mets dans le sac poubelle", 'Une aiguille traverse un gant ou un sac et peut transmettre une infection.'),
  },
  elagage: {
    points: ['Personne ne reste dans la zone de chute pendant la coupe.', "Je porte le pantalon anticoupure, le casque, la visière et les protections auditives.", "Je ne travaille jamais seul, et une personne au sol peut alerter et secourir.", 'Je vérifie la présence de lignes électriques avant de commencer.'],
    questions: ['Quelle est la zone interdite autour de cet arbre ?', 'Qui sait redescendre un grimpeur blessé ?'],
    quiz: q("Un passant entre dans la zone d'élagage. Que faites-vous ?", "J'arrête la coupe jusqu'à son départ", 'Je lui crie de se dépêcher', 'Je coupe une petite branche en attendant', 'La trajectoire d’une branche est imprévisible. La zone doit être vide.'),
  },
  ecran: {
    domaine: 'sante',
    points: ["Je règle mon siège, et le haut de l'écran à hauteur des yeux.", "Je me lève et je regarde au loin régulièrement.", "J'évite les reflets : écran perpendiculaire à la fenêtre."],
    questions: ['Qui a mal au cou ou aux yeux en fin de journée ?', 'Quel poste faut-il régler ?'],
    quiz: q('Comment limiter la fatigue sur écran ?', 'Faire des pauses courtes et régulières', 'Rester assis sans bouger', "Se rapprocher de l'écran", 'Changer de posture et reposer ses yeux limite les douleurs.'),
  },
  tms: {
    domaine: 'sante',
    points: ['Je monte la pièce à ma hauteur au lieu de me pencher.', "J'alterne les gestes et je fais des pauses courtes.", "Je porte des genouillères pour le travail au sol.", "Je signale une douleur qui revient, sans attendre l'arrêt de travail."],
    questions: ['Quel geste répétez-vous le plus ?', 'Quel support ou outil vous soulagerait ?'],
    quiz: q("Vous avez mal à l'épaule depuis deux semaines en fin de poste. Que faites-vous ?", "J'en parle à mon responsable ou à la médecine du travail", "J'attends les congés", 'Je prends un médicament et je continue', 'Une douleur prise tôt se soigne mieux, et le poste peut être adapté.'),
  },
  stress: {
    domaine: 'sante',
    points: ["Je parle d'une surcharge ou d'un conflit avant que la situation se bloque.", "Je peux m'adresser à mon responsable, à la médecine du travail ou aux représentants du personnel.", 'Je fais attention aux collègues qui s’isolent ou s’énervent.'],
    questions: ["Qu'est-ce qui met le plus de pression en ce moment ?", "Qu'est-ce qui aiderait à mieux s'organiser ?"],
    quiz: q('Vous êtes débordé et vous dormez mal depuis des semaines. Que faites-vous ?', "J'en parle à mon responsable ou à la médecine du travail", "Je le cache pour ne pas gêner", 'Je travaille plus tard le soir', "L'employeur doit aussi protéger la santé mentale. En parler permet d'agir."),
  },
  isole: {
    points: ["Je dis où je vais et à quelle heure je dois rappeler.", "Je garde sur moi un téléphone chargé ou le dispositif d'alerte.", "Je ne fais pas seul les tâches interdites : hauteur, électricité sous tension, espace confiné.", "Sans réseau, je conviens d'un autre moyen d'alerte avant de partir."],
    questions: ['Qui travaille seul cette semaine ?', "Combien de temps faudrait-il pour s'apercevoir d'un accident ?"],
    quiz: q("Vous partez travailler seul. Quelle est la règle ?", "Quelqu'un sait où je suis et quand je dois donner des nouvelles", 'Je préviens seulement en cas de problème', 'Je laisse mon téléphone dans le véhicule', "Si vous êtes inconscient, seule l'absence d'appel donnera l'alerte."),
  },
  agression: {
    domaine: 'sante',
    points: ['Je garde mon calme et mes distances, sans répondre à la provocation.', "Je m'en vais si la situation devient menaçante. Le travail peut attendre.", 'Je signale chaque incident, même seulement verbal.'],
    questions: ['Où rencontre-t-on des tensions avec les clients ou le public ?', 'Qui appelle-t-on en cas de menace ?'],
    quiz: q('Un client devient menaçant. Que faites-vous ?', 'Je me retire et je préviens mon responsable', 'Je hausse le ton', 'Je termine le travail coûte que coûte', 'Votre sécurité passe avant la prestation.'),
  },
};

/** Thèmes qui ne sont pas des risques du Document Unique. */
export const FICHES_ENVIRONNEMENT: Fiche[] = [
  {
    id: 'dechets', titre: 'Tri des déchets', domaine: 'environnement', enjeu: 'Pollution des sols et de l’eau, coûts et sanctions',
    points: ['Je trie dans la bonne benne : bois, métal, gravats, emballages, déchets dangereux.', 'Je ne brûle et je n’enterre jamais un déchet.', 'Aérosols, chiffons souillés, huiles et solvants vont avec les déchets dangereux.', 'Je bâche les bennes et je ramasse ce qui s’envole.'],
    questions: ['Quel déchet ne sait-on pas où mettre ?', 'Comment en produire moins sur ce chantier ?'],
    quiz: q('Où jeter un chiffon plein de solvant ?', 'Avec les déchets dangereux', 'Avec les emballages', 'Dans la benne à gravats', 'Il peut polluer et prendre feu. Il suit une filière spéciale.'),
  },
  {
    id: 'deversement', titre: 'Déversement et pollution', domaine: 'environnement', enjeu: "Pollution durable de l'eau et du sol",
    points: ['Je stocke les produits liquides sur un bac de rétention, loin des regards d’eau.', 'Je sais où est le kit absorbant.', "En cas de fuite : j'arrête la source si c'est sans danger, je protège les regards, j'absorbe et je préviens.", 'Je ne vide jamais un produit dans un évier, un regard ou au sol.'],
    questions: ['Où est le kit absorbant le plus proche ?', 'Où sont les regards d’eau à protéger ici ?'],
    quiz: q("Un bidon d'huile se renverse près d'un regard d'eau. Que faites-vous ?", 'Je protège le regard, j’absorbe et je préviens', "Je rince à grande eau", 'Je recouvre de terre', "Rincer envoie l'huile dans le réseau. On contient d'abord, puis on récupère."),
  },
  {
    id: 'nuisances', titre: 'Bruit et gêne du voisinage', domaine: 'environnement', enjeu: 'Gêne des riverains, plaintes et arrêt du chantier',
    points: ['Je respecte les horaires autorisés pour les travaux bruyants.', "J'arrose ou j'aspire pour limiter les poussières.", 'Je coupe le moteur à l’arrêt.', "Je garde la voie publique propre et praticable."],
    questions: ['Qui peut être gêné par notre activité ici ?', 'Quels travaux bruyants peut-on regrouper ?'],
    quiz: q('Votre camion attend vingt minutes devant une école. Que faites-vous ?', 'Je coupe le moteur', 'Je laisse tourner pour la climatisation', 'Je klaxonne pour accélérer', 'Couper le moteur évite du bruit, de la fumée et du carburant perdu.'),
  },
  {
    id: 'ressources', titre: "Économies d'eau et d'énergie", domaine: 'environnement', enjeu: 'Consommation inutile et émissions de gaz à effet de serre',
    points: ["J'éteins les machines, l'éclairage et la climatisation en partant.", "Je signale une fuite d'eau ou d'air comprimé.", "Je regroupe les trajets et les livraisons.", 'Je conduis en souplesse.'],
    questions: ['Où gaspille-t-on le plus ?', 'Quel trajet pourrait-on éviter ?'],
    quiz: q("Vous entendez une fuite d'air comprimé. Que faites-vous ?", 'Je la signale pour réparation', "Je l'ignore, c'est de l'air", 'Je monte la pression', "Une fuite fait tourner le compresseur pour rien, toute l'année."),
  },
];

const FICHES_GENERALES: Fiche[] = [
  {
    id: 'secours', titre: "Réagir en cas d'accident", domaine: 'securite', enjeu: 'Les premières minutes comptent le plus',
    points: ['Je protège la zone pour éviter un second accident.', "J'alerte : 15, 18 ou 112. Par SMS au 114 si je ne peux pas parler ou entendre.", 'Je donne le lieu exact, le nombre de victimes et leur état. Je ne raccroche pas le premier.', "J'appelle le secouriste et je reste avec la victime sans la déplacer, sauf danger immédiat."],
    questions: ['Quelle adresse donner aux secours ici ?', 'Qui est secouriste dans l’équipe ?'],
    quiz: q('Un collègue est blessé. Dans quel ordre agissez-vous ?', 'Je protège la zone, j’alerte, puis je secours', 'Je secours, puis je préviens le bureau', "Je l'emmène à l'hôpital dans ma voiture", "Protéger évite une deuxième victime. Alerter tôt fait arriver les secours plus vite."),
  },
  {
    id: 'presquaccident', titre: "Signaler un presqu'accident", domaine: 'securite', enjeu: "Un presqu'accident non signalé peut devenir un accident grave",
    points: ["Un presqu'accident, c'est un événement qui aurait pu blesser ou polluer.", "Je le signale le jour même, même si personne n'est blessé.", 'On cherche la cause, pas un coupable.', "Le responsable dit à l'équipe ce qui a été décidé."],
    questions: ['Que s’est-il passé de « limite » ce mois-ci ?', "Qu'est-ce qui empêche de le signaler ?"],
    quiz: q("Un outil tombe d'un échafaudage sans toucher personne. Que faites-vous ?", 'Je le signale le jour même', "Rien, personne n'est blessé", "J'en parle si cela se reproduit", "La prochaine fois, quelqu'un sera peut-être dessous. Le signaler permet de corriger avant."),
  },
  {
    id: 'epi', titre: 'Équipements de protection individuelle', domaine: 'securite', enjeu: "Dernière barrière avant la blessure",
    points: ['Je porte ceux qui sont prévus pour ma tâche, même pour une minute.', 'Je les vérifie avant chaque usage et je les range propres.', "Je demande leur remplacement dès qu'ils sont abîmés. L'employeur les fournit.", 'Ils complètent les protections collectives, ils ne les remplacent pas.'],
    questions: ['Quel équipement est inconfortable, et pourquoi ?', 'Que manque-t-il ou que faut-il remplacer ?'],
    quiz: q('Vos lunettes de protection sont rayées et vous voyez mal. Que faites-vous ?', "J'en demande une autre paire avant de continuer", 'Je les retire', 'Je termine la journée avec', 'Un équipement abîmé protège mal ou finit par être retiré. Il se remplace.'),
  },
  {
    id: 'danger-grave', titre: 'Dire stop face à un danger grave', domaine: 'securite', enjeu: 'Un accident grave évité vaut toujours un arrêt de travail',
    points: ["Si je pense qu'un danger grave et immédiat menace ma vie ou ma santé, je m'arrête et je me mets à l'abri.", 'Je préviens tout de suite mon responsable.', 'Je ne crée pas un nouveau danger pour les autres en partant.', "Personne ne reprend tant que le danger n'est pas écarté."],
    questions: ['Quelle situation justifierait un arrêt immédiat ici ?', 'Qu’est-ce qui rend difficile de dire stop ?'],
    quiz: q('Vous pensez être face à un danger grave et immédiat. Que faites-vous ?', "Je m'arrête, je me mets à l'abri et je préviens tout de suite", 'Je termine vite avant de prévenir', "J'attends la prochaine réunion", "Vous avez le droit de vous retirer d'un danger grave et imminent, et le devoir d'alerter."),
  },
  {
    id: 'evacuation', titre: 'Incendie et évacuation', domaine: 'securite', enjeu: 'La fumée tue plus vite que les flammes',
    points: ["À l'alarme, je pars tout de suite, sans récupérer mes affaires.", "Je prends l'escalier, jamais l'ascenseur.", 'Je me baisse s’il y a de la fumée et je ferme les portes derrière moi.', 'Je rejoins le point de rassemblement et je m’y signale.'],
    questions: ['Où est le point de rassemblement ?', 'Qui compte les présents ?'],
    quiz: q("L'alarme incendie sonne. Que faites-vous ?", 'Je sors sans attendre et je rejoins le point de rassemblement', "Je prends l'ascenseur pour aller plus vite", 'Je finis ma tâche puis je sors', "Une évacuation immédiate évite d'être piégé par la fumée. L'ascenseur peut se bloquer."),
  },
  {
    id: 'rangement', titre: 'Ordre et propreté', domaine: 'securite', enjeu: 'Chutes, incendies et temps perdu',
    points: ['Je range au fur et à mesure, pas seulement le vendredi.', 'Chaque outil a une place connue de tous.', 'Je laisse libres les issues, les extincteurs et les tableaux électriques.'],
    questions: ['Quelle zone faut-il ranger en premier ?', 'Qu’est-ce qui n’a pas de place définie ?'],
    quiz: q("Où peut-on stocker du matériel ?", 'Dans une zone prévue, hors des passages et des issues', "Devant l'extincteur, provisoirement", "Dans l'escalier", 'Une issue ou un extincteur bloqué ne sert à rien le jour où on en a besoin.'),
  },
  {
    id: 'addictions', titre: 'Alcool, drogues et médicaments', domaine: 'sante', enjeu: 'Accidents graves, pour soi et pour les autres',
    points: ["Je ne travaille pas et je ne conduis pas sous l'effet de l'alcool ou d'une drogue.", 'Je lis le pictogramme sur mes médicaments : certains empêchent de conduire.', "Je n'ignore pas un collègue en difficulté : je le mets en sécurité et je préviens.", "Le médecin du travail peut aider, dans le respect du secret médical."],
    questions: ['Que fait-on si un collègue n’est pas en état de travailler ?', 'Qui peut aider, en toute confidentialité ?'],
    quiz: q("Un collègue ne semble pas en état de conduire l'engin. Que faites-vous ?", "Je l'empêche de conduire et je préviens le responsable", 'Je le surveille de loin', 'Je ne dis rien', 'Se taire met tout le monde en danger. Le prévenir, c’est le protéger.'),
  },
];

function ficheDuRisque(id: string): Fiche | undefined {
  const modele = getModele(id);
  const plus = PAR_RISQUE[id];
  return modele && plus ? { id, titre: modele.danger, domaine: plus.domaine ?? 'securite', enjeu: modele.dommage, points: plus.points, questions: plus.questions, quiz: plus.quiz } : undefined;
}

export function getFiche(id: string | null): Fiche | undefined {
  if (!id) return undefined;
  return ficheDuRisque(id) ?? [...FICHES_GENERALES, ...FICHES_ENVIRONNEMENT].find((f) => f.id === id);
}

/** Thèmes proposés pour un métier : ses risques, puis les sujets valables partout. */
export function fichesPour(metier: MetierId | null): Fiche[] {
  return [...risquesDuMetier(metier).map((r) => ficheDuRisque(r.id)).filter((f): f is Fiche => Boolean(f)), ...FICHES_GENERALES, ...FICHES_ENVIRONNEMENT];
}
