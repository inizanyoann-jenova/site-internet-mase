import { useContext, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Plus, X } from 'lucide-react';
import { Ajout, Bloc, Cartes, Champ, ChoixMetier, Etiquette, Liste, Phrases, Retirer } from '../components/chantier/champs';
import { Final, Parcours } from '../components/chantier/Parcours';
import { SessionContext } from '../contexts/SessionContext';
import { DUREES, TYPES_REMONTEE, causerieSuivante, choisirTheme, conseilsCauserie, manquesCauserie, nouvelleCauserie, nouvelleRemontee } from '../engine/chantier/causerie';
import { DOMAINES } from '../engine/chantier/commun';
import { fichesPour, getFiche } from '../engine/chantier/fiches';
import { useBrouillon } from '../hooks/useBrouillon';
import type { Domaine, Remontee } from '../types/chantier';

const FILTRES: ['tous' | Domaine, string][] = [['tous', 'Tous'], ...(Object.entries(DOMAINES) as [Domaine, string][])];

export default function CauseriePage() {
  const session = useContext(SessionContext) as Session | null;
  const { doc, update, etat } = useBrouillon('causerie', session?.user.id ?? null, nouvelleCauserie);
  const [filtre, setFiltre] = useState<'tous' | Domaine>('tous');
  const manques = manquesCauserie(doc);
  const fiche = getFiche(doc.themeId);
  const perso = Boolean(doc.titre) && !doc.themeId;
  const majRemontee = (id: string, patch: Partial<Remontee>) => update((d) => ({ remontees: d.remontees.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));

  const etapes = [
    {
      nom: 'Thème', contenu: (
        <div className="du-stack">
          <div><h1>De quoi parle-t-on ?</h1><p className="du-lead" style={{ margin: 0 }}>Une causerie, c'est quinze minutes d'échange sur un seul sujet. Choisissez-le, le reste se prépare tout seul.</p></div>
          <div style={{ maxWidth: 520 }}><Champ label="Nom de l'entreprise" auto="organization" valeur={doc.entreprise} onChange={(entreprise) => update({ entreprise })} /></div>
          <ChoixMetier valeur={doc.metier} onChange={(metier) => update({ metier })} />
          {doc.metier && (
            <Bloc titre="Choisissez un thème" aide="Alternez sécurité, santé et environnement au fil des mois : l'audit vérifie que les trois sont couverts.">
              <div className="du-tabs" role="tablist" aria-label="Domaines">
                {FILTRES.map(([id, nom]) => <button key={id} type="button" role="tab" aria-selected={filtre === id} className="du-tab" onClick={() => setFiltre(id)}>{nom}</button>)}
              </div>
              <Cartes unique choisies={doc.themeId ? [doc.themeId] : []} onChoix={(id) => update(choisirTheme(id))}
                cartes={fichesPour(doc.metier).filter((f) => filtre === 'tous' || f.domaine === filtre).map((f) => ({ id: f.id, titre: f.titre, detail: f.enjeu, domaine: f.domaine }))} />
              <details className="du-card" style={{ marginTop: 18 }} open={perso}>
                <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Un autre sujet ?</summary>
                {perso && (
                  <div className="du-grid" style={{ marginTop: 12 }}>
                    <Champ label="Votre sujet" valeur={doc.titre} onChange={(titre) => update({ titre })} />
                    <Liste label="Domaine" valeur={doc.domaine} options={Object.entries(DOMAINES) as [Domaine, string][]} onChange={(domaine) => update({ domaine })} />
                  </div>
                )}
                {!perso && <Ajout label="Votre sujet" exemple="Nouvelle machine, retour sur un accident" onAjout={(titre) => update({ themeId: null, titre, points: [], questions: [] })} />}
              </details>
            </Bloc>
          )}
        </div>
      ),
    },
    {
      nom: 'Contenu', contenu: (
        <div className="du-stack">
          <div><Etiquette domaine={doc.domaine} /><h1 style={{ marginTop: 6 }}>{doc.titre}</h1><p className="du-lead" style={{ margin: 0 }}>Tout est coché. Retirez ce qui ne vous concerne pas et ajoutez vos exemples.</p></div>
          <Bloc titre="Points à aborder"><Phrases options={fiche?.points ?? []} choisies={doc.points} onChange={(points) => update({ points })} ajout="Ajouter un point" exemple="Ce qui s'est passé la semaine dernière" /></Bloc>
          <Bloc titre="Questions à poser à l'équipe" aide="Laissez l'équipe parler : c'est là que viennent les bonnes idées."><Phrases options={fiche?.questions ?? []} choisies={doc.questions} onChange={(questions) => update({ questions })} ajout="Ajouter une question" /></Bloc>
        </div>
      ),
    },
    {
      nom: 'Réunion', contenu: (
        <div className="du-stack">
          <div><h1>Qui, quand, où ?</h1><p className="du-lead" style={{ margin: 0 }}>Les noms remplissent la feuille de présence. Ils seront repris à la prochaine causerie.</p></div>
          <div className="du-card du-grid">
            <Champ label="Animée par" auto="name" valeur={doc.animateur} onChange={(animateur) => update({ animateur })} />
            <Champ label="Date" type="date" valeur={doc.date} onChange={(date) => update({ date })} />
            <Champ label="Heure" type="time" valeur={doc.heure} onChange={(heure) => update({ heure })} />
            <Liste label="Durée" valeur={doc.duree} options={DUREES.map((m) => [m, `${m} minutes`] as const)} onChange={(duree) => update({ duree })} />
            <Champ label="Lieu" exemple="Dépôt, chantier" valeur={doc.lieu} onChange={(lieu) => update({ lieu })} />
          </div>
          <Bloc titre="Participants" aide="Pensez aux intérimaires et aux sous-traitants présents.">
            <div className="du-chips">
              {doc.participants.map((p) => <button key={p} type="button" className="du-chip" aria-label={`Retirer ${p}`} onClick={() => update((d) => ({ participants: d.participants.filter((x) => x !== p) }))}>{p} <X size={15} aria-hidden style={{ display: 'inline', verticalAlign: '-2px' }} /></button>)}
            </div>
            <Ajout label="Ajouter des personnes" exemple="Séparez plusieurs noms par une virgule" onAjout={(v) => update((d) => ({ participants: [...new Set([...d.participants, ...v.split(/[,;]/).map((n) => n.trim()).filter(Boolean)])] }))} />
          </Bloc>
        </div>
      ),
    },
    {
      nom: 'Remontées', contenu: (
        <div className="du-stack">
          <div><h1>Qu'a dit l'équipe ?</h1><p className="du-lead" style={{ margin: 0 }}>La causerie n'a pas encore eu lieu ? Continuez : le PDF prévoit des lignes à remplir. Vous pourrez revenir compléter ici ensuite.</p></div>
          <div className="du-chips">{TYPES_REMONTEE.map((t) => <button key={t} type="button" className="du-btn alt" onClick={() => update((d) => ({ remontees: [...d.remontees, nouvelleRemontee(t)] }))}><Plus size={18} aria-hidden /> {t}</button>)}</div>
          <div>
            {doc.remontees.map((r) => (
              <div key={r.id} className="du-item">
                <div className="du-item-head"><h3>{r.type}</h3><Retirer quoi={`cette remontée (${r.type})`} onClick={() => update((d) => ({ remontees: d.remontees.filter((x) => x.id !== r.id) }))} /></div>
                <Champ label="Ce qui a été dit" valeur={r.texte} onChange={(texte) => majRemontee(r.id, { texte })} />
                <div className="du-row2">
                  <Champ label="Action décidée" aide="s'il en faut une" valeur={r.label} onChange={(label) => majRemontee(r.id, { label })} />
                  <Champ label="Qui s'en occupe" valeur={r.pilote} onChange={(pilote) => majRemontee(r.id, { pilote })} />
                  <Champ label="Pour quand" type="date" valeur={r.echeance} onChange={(echeance) => majRemontee(r.id, { echeance })} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      nom: 'Document', contenu: (
        <Final titre="Votre causerie est prête" chemin="/causerie" connecte={Boolean(session)} conseils={conseilsCauserie(doc)}
          resume={`« ${doc.titre} », ${doc.points.length} point${doc.points.length > 1 ? 's' : ''} à aborder, ${doc.participants.length} participant${doc.participants.length > 1 ? 's' : ''}.`}
          principal={{ label: 'Télécharger la causerie', creer: async () => (await import('../engine/chantier/CauseriePdf')).telechargerCauserie(doc) }}
          suite={['Faites signer la feuille de présence à la fin de l’échange.', 'Dites à l’équipe ce que deviennent ses remontées.', "Classez le document signé : il prouve à l'audit que vos animations ont lieu."]}>
          <button type="button" className="du-btn alt" style={{ marginTop: 18 }} onClick={() => { if (window.confirm('Préparer une nouvelle causerie ? Celle-ci sera effacée de cet appareil. Vérifiez que vous l’avez téléchargée.')) update(causerieSuivante(doc)); }}>Préparer la causerie suivante</button>
        </Final>
      ),
    },
  ].map((e, i) => ({ ...e, manque: manques[i] }));

  return <Parcours outil="Causerie sécurité" etapes={etapes} etape={doc.etape} onAller={(etape) => update({ etape })} etat={etat} />;
}
