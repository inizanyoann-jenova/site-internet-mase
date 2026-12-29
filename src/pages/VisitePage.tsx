import { useContext, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Bloc, Champ, ChoixMetier, Etiquette, Phrases } from '../components/chantier/champs';
import { Final, Parcours } from '../components/chantier/Parcours';
import { SessionContext } from '../contexts/SessionContext';
import { ASPECTS, POSITIFS, conseilsVisite, ecartVide, enEcart, manquesVisite, nouvelleVisite, observes, pointsPour, visiteSuivante } from '../engine/chantier/visite';
import { useBrouillon } from '../hooks/useBrouillon';
import type { Aspect, Ecart } from '../types/chantier';

const IMMEDIATE = 'Corrigé tout de suite, pendant la visite';

export default function VisitePage() {
  const session = useContext(SessionContext) as Session | null;
  const { doc, update, etat } = useBrouillon('visite', session?.user.id ?? null, nouvelleVisite);
  const [aspect, setAspect] = useState<Aspect>('humain');
  const manques = manquesVisite(doc);
  const points = pointsPour(doc.metier);
  const ecarts = enEcart(doc);
  const aspects = Object.keys(ASPECTS) as Aspect[];
  const suivant = aspects[aspects.indexOf(aspect) + 1];

  // Un second appui sur la même réponse l'efface : le point redevient « non observé ».
  const repondre = (id: string, r: 'conforme' | 'ecart') => update((d) => {
    const { [id]: avant, ...reste } = d.reponses;
    return { reponses: avant === r ? reste : { ...reste, [id]: r } };
  });
  const majEcart = (id: string, patch: Partial<Ecart>) => update((d) => ({ ecarts: { ...d.ecarts, [id]: { ...(d.ecarts[id] ?? ecartVide('')), ...patch } } }));

  const etapes = [
    {
      nom: 'Visite', contenu: (
        <div className="du-stack">
          <div><h1>Votre visite de terrain</h1><p className="du-lead" style={{ margin: 0 }}>Vingt minutes sur place, téléphone en main. Vous repartez avec un compte rendu et des actions claires.</p></div>
          <div className="du-card du-grid">
            <Champ label="Nom de l'entreprise" auto="organization" valeur={doc.entreprise} onChange={(entreprise) => update({ entreprise })} />
            <Champ label="Lieu visité" exemple="Chantier, atelier, bureaux" valeur={doc.lieu} onChange={(lieu) => update({ lieu })} />
            <Champ label="Visite faite par" auto="name" valeur={doc.visiteur} onChange={(visiteur) => update({ visiteur })} />
            <Champ label="Date" type="date" valeur={doc.date} onChange={(date) => update({ date })} />
            <Champ label="Activité observée" exemple="Pose de chemins de câbles" valeur={doc.activite} onChange={(activite) => update({ activite })} />
            <Champ label="Personnes rencontrées" valeur={doc.rencontres} onChange={(rencontres) => update({ rencontres })} />
          </div>
          <ChoixMetier titre="Quel métier observez-vous ?" valeur={doc.metier} onChange={(metier) => update({ metier })} />
        </div>
      ),
    },
    {
      nom: 'Contrôle', contenu: (
        <div>
          <h1>Que voyez-vous ?</h1>
          <p className="du-lead">Répondez seulement à ce que vous avez vraiment vu. Un point sans réponse sortira « non observé ». {observes(doc).length} sur {points.length} pour l'instant.</p>
          <div className="du-tabs" role="tablist" aria-label="Aspects">
            {aspects.map((a) => { const s = points.filter((x) => x.aspect === a); return <button key={a} type="button" role="tab" aria-selected={a === aspect} className="du-tab" onClick={() => setAspect(a)}>{ASPECTS[a].nom} ({s.filter((x) => doc.reponses[x.id]).length}/{s.length})</button>; })}
          </div>
          <p className="du-sub">{ASPECTS[aspect].aide}</p>
          {points.filter((x) => x.aspect === aspect).map((x) => (
            <div key={x.id} className="du-point" role="group" aria-label={x.texte}>
              <div><Etiquette domaine={x.domaine} /><p>{x.texte}</p></div>
              <div className="du-choix">
                <button type="button" className="ok" aria-pressed={doc.reponses[x.id] === 'conforme'} onClick={() => repondre(x.id, 'conforme')}>Conforme</button>
                <button type="button" className="ko" aria-pressed={doc.reponses[x.id] === 'ecart'} onClick={() => repondre(x.id, 'ecart')}>Écart</button>
              </div>
            </div>
          ))}
          {suivant && <p style={{ marginTop: 22 }}><button type="button" className="du-btn alt" onClick={() => { setAspect(suivant); window.scrollTo({ top: 0 }); }}>Voir ensuite : {ASPECTS[suivant].nom.toLowerCase()}</button></p>}
        </div>
      ),
    },
    {
      nom: 'Actions', contenu: (
        <div className="du-stack">
          <div><h1>Ce qui va, ce qui change</h1><p className="du-lead" style={{ margin: 0 }}>{ecarts.length ? "Pour chaque écart : ce que vous avez vu, l'action, un nom et une date." : 'Aucun écart relevé. Notez ce qui fonctionne bien.'}</p></div>
          {ecarts.length > 0 && (
            <Bloc titre={`Écarts (${ecarts.length})`}>
              {ecarts.map((x) => {
                const e = doc.ecarts[x.id] ?? ecartVide('');
                return (
                  <div key={x.id} className="du-item" style={{ borderLeft: '6px solid #991b1b' }}>
                    <Etiquette domaine={x.domaine} />
                    <h3 style={{ fontSize: 22, margin: '6px 0 12px' }}>{x.texte}</h3>
                    <Champ label="Ce que vous avez vu" valeur={e.constat} onChange={(constat) => majEcart(x.id, { constat })} />
                    {e.label !== x.action && <button type="button" className="du-chip" style={{ marginTop: 12 }} onClick={() => majEcart(x.id, { label: x.action })}>Proposer : {x.action}</button>}
                    <div className="du-row2">
                      <Champ label="Action" valeur={e.label} onChange={(label) => majEcart(x.id, { label })} />
                      <Champ label="Qui s'en occupe" valeur={e.pilote} onChange={(pilote) => majEcart(x.id, { pilote })} />
                      <Champ label="Pour quand" type="date" min={doc.date} valeur={e.echeance} onChange={(echeance) => majEcart(x.id, { echeance })} />
                    </div>
                    <div style={{ marginTop: 12 }}><Phrases options={[IMMEDIATE]} choisies={e.immediate ? [IMMEDIATE] : []} onChange={(v) => majEcart(x.id, v.length ? { immediate: true, echeance: doc.date, pilote: e.pilote || doc.visiteur } : { immediate: false })} /></div>
                  </div>
                );
              })}
            </Bloc>
          )}
          <Bloc titre="Points positifs"><Phrases options={POSITIFS} choisies={doc.positifs} onChange={(positifs) => update({ positifs })} ajout="Ajouter un point positif" /></Bloc>
        </div>
      ),
    },
    {
      nom: 'Document', contenu: (
        <Final titre="Votre compte rendu est prêt" chemin="/visite-terrain" connecte={Boolean(session)} conseils={conseilsVisite(doc)}
          resume={`${doc.lieu} : ${observes(doc).length} points observés, ${ecarts.length} écart${ecarts.length > 1 ? 's' : ''}, ${doc.positifs.length} point${doc.positifs.length > 1 ? 's' : ''} positif${doc.positifs.length > 1 ? 's' : ''}.`}
          principal={{ label: 'Télécharger le compte rendu', creer: async () => (await import('../engine/chantier/VisitePdf')).telechargerVisite(doc) }}
          suite={["Partagez le résultat avec l'équipe visitée, en commençant par le positif.", "Reportez les actions dans votre plan d'actions et notez la date de réalisation.", "Variez les lieux, les équipes et les activités : l'audit regarde si toute l'entreprise est couverte."]}>
          <button type="button" className="du-btn alt" style={{ marginTop: 18 }} onClick={() => { if (window.confirm('Commencer une nouvelle visite ? Celle-ci sera effacée de cet appareil. Vérifiez que vous l’avez téléchargée.')) { update(visiteSuivante(doc)); setAspect('humain'); } }}>Commencer une nouvelle visite</button>
        </Final>
      ),
    },
  ].map((e, i) => ({ ...e, manque: manques[i] }));

  return <Parcours outil="Visite de terrain" etapes={etapes} etape={doc.etape} onAller={(etape) => update({ etape })} etat={etat} />;
}
