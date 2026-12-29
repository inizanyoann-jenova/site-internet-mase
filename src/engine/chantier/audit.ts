import type { AuditDoc, ReponseAudit, Situation } from '../../types/chantier';
import { aujourdhui } from '../duerp/duerp';
import { AXES, type Axe, type QuestionAudit } from './audit-questions';
import { base, type Profil } from './commun';

export const SITUATIONS: { id: Situation; titre: string; detail: string }[] = [
  { id: 'client', titre: 'Nous intervenons chez des clients', detail: 'Usines, chantiers, sites en activité' },
  { id: 'interim', titre: 'Nous employons des temporaires', detail: 'Intérimaires, CDD, apprentis, stagiaires' },
  { id: 'soustraitance', titre: 'Nous faisons appel à des sous-traitants', detail: 'Même de temps en temps' },
  { id: 'pret', titre: 'Nous prêtons du matériel', detail: "À d'autres entreprises" },
  { id: 'certifie', titre: 'Nous avons déjà passé un audit MASE', detail: 'Certification obtenue ou non' },
];
export const VALEURS: Record<ReponseAudit, number> = { oui: 1, partiel: 0.5, non: 0 };
export const REPONSES: Record<ReponseAudit, string> = { oui: 'Oui', partiel: 'En partie', non: 'Non' };

export function nouvelAudit(p: Profil): AuditDoc {
  return { ...base(p), responsable: p.responsable, date: aujourdhui(), situations: [], reponses: {}, suivi: {}, precedent: null };
}

export const questionsDe = (axe: Axe, d: Pick<AuditDoc, 'situations'>) => axe.questions.filter((q) => !q.si || d.situations.includes(q.si));
export const toutes = (d: Pick<AuditDoc, 'situations'>) => AXES.flatMap((a) => questionsDe(a, d));

/** Part des points acquis, de 0 à 100, selon le poids de chaque question répondue. */
export function score(questions: QuestionAudit[], d: Pick<AuditDoc, 'reponses'>): number {
  const faites = questions.filter((q) => d.reponses[q.id]);
  const total = faites.reduce((s, q) => s + q.poids, 0);
  return total ? Math.round((100 * faites.reduce((s, q) => s + q.poids * VALEURS[d.reponses[q.id]], 0)) / total) : 0;
}

/** Points à travailler, ceux qui font gagner le plus en premier. */
export function aTravailler(d: AuditDoc): QuestionAudit[] {
  const gain = (q: QuestionAudit) => q.poids * (1 - VALEURS[d.reponses[q.id]]);
  return toutes(d).filter((q) => d.reponses[q.id] && d.reponses[q.id] !== 'oui').sort((a, b) => gain(b) - gain(a));
}

export function auditSuivant(d: AuditDoc): Partial<AuditDoc> {
  return { precedent: { date: d.date, score: score(toutes(d), d) }, date: aujourdhui(), etape: 1 };
}

export function manquesAudit(d: AuditDoc): string[] {
  return [
    !d.entreprise.trim() ? "Indiquez le nom de l'entreprise." : !d.responsable.trim() ? 'Indiquez qui fait cet audit à blanc.' : !d.date ? 'Indiquez la date.' : '',
    ...AXES.map((a) => {
      const reste = questionsDe(a, d).filter((q) => !d.reponses[q.id]).length;
      return reste ? `Encore ${reste} question${reste > 1 ? 's' : ''}.` : '';
    }),
    '',
  ];
}

export function conseilsAudit(d: AuditDoc): string[] {
  const points = aTravailler(d);
  const sansNom = points.slice(0, 10).filter((q) => !d.suivi[q.id]?.pilote.trim() || !d.suivi[q.id]?.echeance).length;
  return [
    points.some((q) => q.id === 'application') ? "Commencez par le terrain : l'application des mesures est la question qui rapporte le plus de points." : '',
    sansNom ? `${sansNom} action${sansNom > 1 ? 's' : ''} prioritaire${sansNom > 1 ? 's' : ''} sans nom ou sans date. Vous pouvez aussi les remplir à la main sur le PDF.` : '',
  ].filter(Boolean);
}
