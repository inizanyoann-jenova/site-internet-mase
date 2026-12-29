// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { METIERS, RISQUES } from '../duerp/library';
import { conseilsAccueil, manquesAccueil, nouvelAccueil, questionnaire, trierRisques } from './accueil';
import { PROFIL_VIDE, risquesDuMetier } from './commun';
import { causerieSuivante, choisirTheme, manquesCauserie, nouvelleCauserie } from './causerie';
import { exempleAccueil, exempleCauserie, exemplePlan, exempleVisite } from './exemples';
import { TRAVAUX_DANGEREUX, changerRole, interferencesPour, manquesPrevention, nomPropre, nouveauPlan, raisonsEcrit } from './prevention';
import { conseilsVisite, enEcart, manquesVisite, nouvelleVisite, pointsPour } from './visite';
import { FICHES_ENVIRONNEMENT, fichesPour, getFiche } from './fiches';

describe('fiches', () => {
  it('couvre chaque risque de la bibliothèque', () => {
    for (const r of RISQUES) expect(getFiche(r.id)?.points.length, r.id).toBeGreaterThan(2);
  });
  it('propose les trois domaines à chaque métier, sans doublon', () => {
    for (const { id } of METIERS) {
      const fiches = fichesPour(id);
      expect(new Set(fiches.map((f) => f.domaine)).size, id).toBe(3);
      expect(new Set(fiches.map((f) => f.id)).size, id).toBe(fiches.length);
    }
  });
});

describe('accueil sécurité', () => {
  it('guide étape par étape', () => {
    expect(manquesAccueil(nouvelAccueil(PROFIL_VIDE))[0]).toContain('nom et le métier');
    expect(manquesAccueil(exempleAccueil()).every((m) => !m)).toBe(true);
    expect(manquesAccueil({ ...exempleAccueil(), risques: ['hauteur', 'electrique', 'route'] })[1]).toContain('environnement');
  });
  it("signale des retours d'expérience qui ne sont que des exemples", () => {
    const doc = exempleAccueil();
    expect(conseilsAccueil(doc)).toEqual([]);
    expect(conseilsAccueil({ ...doc, rex: doc.rex.filter((r) => r.type) })[0]).toContain('exemples');
  });
  it('pose au plus 12 questions, dont une sur l’environnement, avec une bonne réponse exacte', () => {
    for (const { id } of METIERS) {
      const risques = [...risquesDuMetier(id).map((r) => r.id), 'dechets'];
      const qs = questionnaire({ ...exempleAccueil(), metier: id, risques });
      expect(qs.length).toBe(12);
      expect(qs.some((q) => q.question === getFiche('dechets')!.quiz.question)).toBe(true);
      expect(new Set(qs.map((q) => q.bonne)).size).toBe(3);
      for (const q of qs) expect([...RISQUES.map((r) => r.id), ...FICHES_ENVIRONNEMENT.map((f) => f.id), 'secours', 'danger-grave', 'presquaccident', 'evacuation', 'epi'].some((f) => getFiche(f)!.quiz.bonne === q.choix[q.bonne])).toBe(true);
    }
  });
  it("écarte les risques d'un autre métier", () => {
    expect(trierRisques('bureau', ['ensevelissement', 'ecran', 'dechets'])).toEqual(['ecran', 'dechets']);
  });
});

describe('causerie', () => {
  it('coche le contenu du thème et guide étape par étape', () => {
    expect(manquesCauserie({ ...nouvelleCauserie(PROFIL_VIDE), entreprise: 'A', metier: 'btp' })[0]).toContain('thème');
    expect(choisirTheme('dechets')).toMatchObject({ domaine: 'environnement', titre: 'Tri des déchets' });
    const doc = exempleCauserie();
    expect(manquesCauserie(doc).every((m) => !m)).toBe(true);
    doc.remontees[0].echeance = '';
    expect(manquesCauserie(doc)[3]).toContain('nom et une date');
  });
  it("garde l'équipe pour la suivante, sans les remontées", () => {
    const suite = causerieSuivante(exempleCauserie());
    expect(suite.participants).toHaveLength(5);
    expect([suite.remontees.length, suite.titre, suite.etape]).toEqual([0, '', 0]);
  });
});

describe('visite de terrain', () => {
  it('couvre chaque aspect et chaque domaine pour tous les métiers', () => {
    for (const { id } of METIERS) {
      const points = pointsPour(id);
      expect(new Set(points.map((x) => x.id)).size, id).toBe(points.length);
      for (const aspect of ['humain', 'organisation', 'technique']) {
        expect(new Set(points.filter((x) => x.aspect === aspect).map((x) => x.domaine)).size, aspect).toBe(3);
      }
    }
  });
  it('exige les trois aspects et une action complète par écart', () => {
    const doc = { ...nouvelleVisite(PROFIL_VIDE), entreprise: 'A', metier: 'btp' as const, lieu: 'L', visiteur: 'V', reponses: { 'h-epi': 'conforme' as const } };
    expect(manquesVisite(doc)[1]).toContain('organisation');
    expect(conseilsVisite(doc)[1]).toContain('environnement');
    const plein = exempleVisite();
    expect(manquesVisite(plein).every((m) => !m)).toBe(true);
    expect(enEcart(plein)).toHaveLength(3);
    expect(manquesVisite({ ...plein, ecarts: {} })[2]).toContain('Complétez');
  });
});

describe('plan de prévention', () => {
  it('dit quand le plan écrit est obligatoire', () => {
    const doc = exemplePlan();
    expect(raisonsEcrit({ ...doc, heures: '399', dangereux: [] })).toEqual([]);
    expect(raisonsEcrit({ ...doc, heures: '400', dangereux: [] })).toHaveLength(1);
    expect(raisonsEcrit({ ...doc, heures: '10', dangereux: [16] })).toHaveLength(1);
    expect(TRAVAUX_DANGEREUX).toHaveLength(21);
  });
  it('exige chaque mention obligatoire', () => {
    const plein = exemplePlan();
    expect(manquesPrevention(plein).every((m) => !m)).toBe(true);
    const sans = (patch: Partial<typeof plein>, etape: number) => expect(manquesPrevention({ ...plein, ...patch })[etape], JSON.stringify(patch)).not.toBe('');
    sans({ exterieures: [{ ...plein.exterieures[0], chef: '' }] }, 0);
    sans({ fin: '2027-01-01' }, 1);
    sans({ inspectionDate: '2027-02-02' }, 2);
    sans({ amiante: '' }, 2);
    sans({ entretienLocaux: '' }, 2);
    sans({ interferences: [{ ...plein.interferences[0], phase: '' }] }, 3);
    sans({ materiel: [] }, 3);
    sans({ instructions: [] }, 3);
    sans({ alerte: '' }, 4);
    sans({ commandement: '' }, 4);
  });
  it('échange les identités quand on change de rôle, sans rien perdre', () => {
    const doc = nouveauPlan({ ...PROFIL_VIDE, entreprise: 'Moi', responsable: 'Camille' });
    const eu = { ...doc, ...changerRole(doc, 'EU') };
    expect([eu.utilisatrice.nom, eu.exterieures[0].nom, nomPropre(eu)]).toEqual(['Moi', '', 'Moi']);
    expect({ ...eu, ...changerRole(eu, 'EE') }).toEqual(doc);
  });
  it('adapte les risques au métier', () => {
    expect(interferencesPour('btp').some((i) => i.id === 'fouille')).toBe(true);
    expect(interferencesPour('bureau').some((i) => i.id === 'fouille')).toBe(false);
  });
});
