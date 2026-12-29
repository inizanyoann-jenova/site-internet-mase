import { useContext } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Link } from 'react-router-dom';
import { Bloc, Cartes, Champ } from '../components/chantier/champs';
import { Final, Parcours } from '../components/chantier/Parcours';
import { SessionContext } from '../contexts/SessionContext';
import { REPONSES, SITUATIONS, aTravailler, auditSuivant, conseilsAudit, manquesAudit, nouvelAudit, questionsDe, score, toutes } from '../engine/chantier/audit';
import { AXES, OUTILS_SITE } from '../engine/chantier/audit-questions';
import { basculer } from '../engine/chantier/commun';
import { formatDate } from '../engine/duerp/duerp';
import { useBrouillon } from '../hooks/useBrouillon';
import type { ReponseAudit, Situation } from '../types/chantier';

const CLASSES: Record<ReponseAudit, string> = { oui: 'ok', partiel: 'moyen', non: 'ko' };
const CHOIX = Object.entries(REPONSES) as [ReponseAudit, string][];

export default function AuditBlancPage() {
  const session = useContext(SessionContext) as Session | null;
  const { doc, update, etat } = useBrouillon('audit', session?.user.id ?? null, nouvelAudit);
  const manques = manquesAudit(doc);
  const points = aTravailler(doc);
  const total = score(toutes(doc), doc);
  const suivre = (id: string, patch: Partial<{ pilote: string; echeance: string }>) =>
    update((d) => ({ suivi: { ...d.suivi, [id]: { ...(d.suivi[id] ?? { pilote: '', echeance: '' }), ...patch } } }));

  const etapes = [
    {
      nom: 'Départ', contenu: (
        <div className="du-stack">
          <div><h1>Où en êtes-vous avant l'audit MASE ?</h1><p className="du-lead" style={{ margin: 0 }}>Répondez à {toutes(doc).length} questions simples. Vous saurez ce qui est prêt, ce qui manque et par quoi commencer. Vous pouvez vous arrêter et reprendre plus tard.</p></div>
          <div className="du-card du-grid">
            <Champ label="Nom de l'entreprise" auto="organization" valeur={doc.entreprise} onChange={(entreprise) => update({ entreprise })} />
            <Champ label="Audit à blanc fait par" auto="name" valeur={doc.responsable} onChange={(responsable) => update({ responsable })} />
            <Champ label="Date" type="date" valeur={doc.date} onChange={(date) => update({ date })} />
          </div>
          <Bloc titre="Qu'est-ce qui vous concerne ?" aide="Cochez tout ce qui est vrai. Les autres questions ne seront pas posées.">
            <Cartes cartes={SITUATIONS} choisies={doc.situations} onChoix={(id) => update((d) => ({ situations: basculer(d.situations, id as Situation) }))} />
          </Bloc>
        </div>
      ),
    },
    ...AXES.map((axe) => {
      const questions = questionsDe(axe, doc);
      return {
        nom: axe.court, contenu: (
          <div>
            <h1>{axe.question}</h1>
            <p className="du-lead">Répondez « oui » seulement si vous pouvez le prouver. Vous ne savez pas ? Répondez « non », ce sera à vérifier. {questions.filter((q) => doc.reponses[q.id]).length} sur {questions.length}.</p>
            {questions.map((q) => (
              <div key={q.id} className="du-point" role="group" aria-label={q.question}>
                <div><p>{q.question.replace(/ (?=[?:;])/g, '\u00a0')}</p><span className="du-preuve">L'auditeur demandera : {q.preuve}</span></div>
                <div className="du-choix">
                  {CHOIX.map(([r, l]) => <button key={r} type="button" className={CLASSES[r]} aria-pressed={doc.reponses[q.id] === r} onClick={() => update((d) => ({ reponses: { ...d.reponses, [q.id]: r } }))}>{l}</button>)}
                </div>
              </div>
            ))}
          </div>
        ),
      };
    }),
    {
      nom: 'Résultat', contenu: (
        <Final titre={`${total} % des points sont prêts`} chemin="/audit-a-blanc" connecte={Boolean(session)} conseils={conseilsAudit(doc)}
          resume={`${points.length ? `${points.length} point${points.length > 1 ? 's' : ''} à travailler sur ${toutes(doc).length}.` : 'Aucun point à travailler selon vos réponses.'}${doc.precedent ? ` La dernière fois, le ${formatDate(doc.precedent.date)}, vous étiez à ${doc.precedent.score} %.` : ''} C'est un repère, pas la note officielle : l'auditeur vérifie aussi le terrain.`}
          principal={{ label: "Télécharger le bilan et le plan d'actions", creer: async () => (await import('../engine/chantier/AuditPdf')).telechargerAudit(doc) }}
          suite={['Traitez les premières actions de la liste : ce sont elles qui rapportent le plus.', 'Rassemblez les preuves citées dans le PDF au même endroit.', "Refaites l'audit à blanc dans quelques semaines pour mesurer vos progrès."]}>
          <button type="button" className="du-btn alt" style={{ marginTop: 18 }} onClick={() => update(auditSuivant)}>Refaire l'audit en gardant mes réponses</button>
          <div className="du-axes">
            <h2>Axe par axe</h2>
            {AXES.map((a, i) => { const v = score(questionsDe(a, doc), doc); return <div key={a.nom}><span>{i + 1}. {a.nom}</span><i aria-hidden><b style={{ width: `${v}%` }} /></i><strong>{v} %</strong></div>; })}
          </div>
          {points.length > 0 && (
            <div>
              <h2 style={{ fontSize: 26, margin: '30px 0 4px' }}>{points.length > 10 ? 'Par quoi commencer : les 10 premières' : 'Par quoi commencer'}</h2>
              {points.length > 10 && <p className="du-sub">Les {points.length} actions sont dans le PDF.</p>}
              {points.slice(0, 10).map((q, i) => (
                <div key={q.id} className="du-item">
                  <h3 style={{ fontSize: 20, margin: 0 }}>{i + 1}. {q.action}</h3>
                  {q.outil && <p style={{ margin: '6px 0 0' }}><Link className="du-link" to={OUTILS_SITE[q.outil].chemin}>Ouvrir l'outil {OUTILS_SITE[q.outil].nom}</Link></p>}
                  <div className="du-grid" style={{ marginTop: 10 }}>
                    <Champ label="Qui s'en occupe" valeur={doc.suivi[q.id]?.pilote ?? ''} onChange={(pilote) => suivre(q.id, { pilote })} />
                    <Champ label="Pour quand" type="date" min={doc.date} valeur={doc.suivi[q.id]?.echeance ?? ''} onChange={(echeance) => suivre(q.id, { echeance })} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Final>
      ),
    },
  ].map((e, i) => ({ ...e, manque: manques[i] }));

  return <Parcours outil="Audit à blanc" etapes={etapes} etape={doc.etape} onAller={(etape) => update({ etape })} etat={etat} />;
}
