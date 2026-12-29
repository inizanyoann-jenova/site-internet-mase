import { useContext } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Plus } from 'lucide-react';
import { Ajout, Bloc, Cartes, Champ, ChoixMetier, Liste, Phrases, Retirer } from '../components/chantier/champs';
import { Final, Parcours } from '../components/chantier/Parcours';
import { SessionContext } from '../contexts/SessionContext';
import { ACCES_ANALYSE, CIRCULATION, REGLES, STATUTS, conseilsAccueil, estRenforce, interditsPour, manquesAccueil, nouvelAccueil, nouvelArrivant, questionnaire, rexPour, trierRisques } from '../engine/chantier/accueil';
import type { PartieAccueil } from '../engine/chantier/AccueilPdf';
import { basculer, risquesDuMetier } from '../engine/chantier/commun';
import { FICHES_ENVIRONNEMENT, getFiche } from '../engine/chantier/fiches';
import { aujourdhui } from '../engine/duerp/duerp';
import { useBrouillon } from '../hooks/useBrouillon';
import type { Arrivant, Rex } from '../types/chantier';

export default function AccueilPage() {
  const session = useContext(SessionContext) as Session | null;
  const { doc, update, etat } = useBrouillon('accueil', session?.user.id ?? null, nouvelAccueil);
  const manques = manquesAccueil(doc);
  const choisir = (id: string) => update((d) => {
    const risques = trierRisques(d.metier, basculer(d.risques, id));
    // Une interdiction liée à un risque retiré n'a plus lieu d'être.
    const retires = interditsPour(d.risques).filter((i) => !interditsPour(risques).includes(i));
    return { risques, interdits: d.interdits.filter((i) => !retires.includes(i)) };
  });
  const majRex = (id: string, patch: Partial<Rex>) => update((d) => ({ rex: d.rex.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  const majArrivant = (id: string, patch: Partial<Arrivant>) => update((d) => ({ arrivants: d.arrivants.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));
  const pdf = (parties?: PartieAccueil[]) => async () => (await import('../engine/chantier/AccueilPdf')).telechargerAccueil(doc, parties);

  const etapes = [
    {
      nom: 'Entreprise', contenu: (
        <div className="du-stack">
          <div><h1>Accueillir une nouvelle personne</h1><p className="du-lead" style={{ margin: 0 }}>Vous obtenez un livret adapté à votre métier, un questionnaire et une attestation à signer. Le livret se réutilise pour chaque arrivée.</p></div>
          <div className="du-grid">
            <Champ label="Nom de l'entreprise" auto="organization" valeur={doc.entreprise} onChange={(entreprise) => update({ entreprise })} />
            <Champ label="Qui fait l'accueil" auto="name" valeur={doc.responsable} onChange={(responsable) => update({ responsable })} />
          </div>
          <ChoixMetier valeur={doc.metier} onChange={(metier) => update((d) => ({ metier, risques: trierRisques(metier, d.risques) }))} />
          <Bloc titre="Qui fait quoi" aide="Nom et téléphone si possible. Le nouvel arrivant saura à qui s'adresser.">
            <div className="du-card du-grid">
              <Champ label="Direction" valeur={doc.dirigeant} onChange={(dirigeant) => update({ dirigeant })} />
              <Champ label="Responsable sécurité" valeur={doc.referentSse} onChange={(referentSse) => update({ referentSse })} />
              <Champ label="Service de santé au travail" valeur={doc.santeTravail} onChange={(santeTravail) => update({ santeTravail })} />
              <Champ label="Représentants du personnel" aide="s'il y en a" valeur={doc.representants} onChange={(representants) => update({ representants })} />
            </div>
          </Bloc>
        </div>
      ),
    },
    {
      nom: 'Risques', contenu: (
        <div className="du-stack">
          <div><h1>À quoi sera-t-elle exposée ?</h1><p className="du-lead" style={{ margin: 0 }}>Cochez les risques du poste. Pour chacun, le livret explique les bons gestes et le questionnaire vérifie qu'ils sont compris.</p></div>
          <Bloc titre="Risques du métier"><Cartes choisies={doc.risques} onChoix={choisir} cartes={risquesDuMetier(doc.metier).map((r) => ({ id: r.id, titre: r.danger, detail: r.situation, domaine: getFiche(r.id)?.domaine }))} /></Bloc>
          <Bloc titre="Environnement"><Cartes choisies={doc.risques} onChoix={choisir} cartes={FICHES_ENVIRONNEMENT.map((f) => ({ id: f.id, titre: f.titre, detail: f.enjeu, domaine: f.domaine }))} /></Bloc>
        </div>
      ),
    },
    {
      nom: 'Règles', contenu: (
        <div className="du-stack">
          <div><h1>Les règles chez vous</h1><p className="du-lead" style={{ margin: 0 }}>Cochez celles que vous appliquez vraiment. Vous pouvez ajouter les vôtres.</p></div>
          <Bloc titre="Règles de base"><Phrases options={REGLES} choisies={doc.regles} onChange={(regles) => update({ regles })} ajout="Ajouter une règle" /></Bloc>
          <Bloc titre="Interdit sans autorisation"><Phrases options={interditsPour(doc.risques)} choisies={doc.interdits} onChange={(interdits) => update({ interdits })} ajout="Ajouter une interdiction" /></Bloc>
          <Bloc titre="Circulation"><Phrases options={CIRCULATION} choisies={doc.circulation} onChange={(circulation) => update({ circulation })} ajout="Ajouter une règle de circulation" /></Bloc>
          <Bloc titre="Documents à connaître">
            <div className="du-chips">{ACCES_ANALYSE.map((a) => <button key={a} type="button" className="du-chip" aria-pressed={doc.accesAnalyse === a} onClick={() => update({ accesAnalyse: a })}>{a}</button>)}</div>
            <div className="du-card du-grid">
              <Champ label="Où consulter l'analyse des risques" valeur={doc.accesAnalyse} onChange={(accesAnalyse) => update({ accesAnalyse })} />
              <Champ label="Où lire le règlement intérieur" aide="s'il existe" valeur={doc.reglement} onChange={(reglement) => update({ reglement })} />
              <Champ label="Formations demandées par vos clients" aide="si besoin" exemple="Habilitation de site, accueil spécifique" valeur={doc.exigencesClients} onChange={(exigencesClients) => update({ exigencesClients })} />
            </div>
          </Bloc>
        </div>
      ),
    },
    {
      nom: 'Secours', contenu: (
        <div className="du-stack">
          <div><h1>En cas de problème</h1><p className="du-lead" style={{ margin: 0 }}>Les numéros d'urgence et la conduite à tenir sont déjà dans le livret. Il manque ce qui est propre à votre entreprise.</p></div>
          <div className="du-card du-grid">
            <Champ label="Point de rassemblement" exemple="Parking devant l'entrée" valeur={doc.rassemblement} onChange={(rassemblement) => update({ rassemblement })} />
            <Champ label="Secouristes" exemple="Nom, téléphone" valeur={doc.secouristes} onChange={(secouristes) => update({ secouristes })} />
            <Champ label="Trousse de secours" exemple="Dans chaque véhicule" valeur={doc.trousse} onChange={(trousse) => update({ trousse })} />
          </div>
          <Bloc titre="Retours d'expérience" aide="Racontez un accident ou un presqu'accident vécu, et ce que vous avez changé. Pas encore de cas ? Partez d'un exemple du métier.">
            <div className="du-chips">
              {rexPour(doc.risques).filter((x) => !doc.rex.some((r) => r.type && r.faits === x.faits)).map((x) => (
                <button key={x.risque} type="button" className="du-chip" onClick={() => update((d) => ({ rex: [...d.rex, { id: crypto.randomUUID(), faits: x.faits, lecon: x.lecon, type: true }] }))}>Exemple : {getFiche(x.risque)?.titre.toLowerCase()}</button>
              ))}
              <button type="button" className="du-btn alt" onClick={() => update((d) => ({ rex: [...d.rex, { id: crypto.randomUUID(), faits: '', lecon: '', type: false }] }))}><Plus size={18} aria-hidden /> Écrire un fait vécu</button>
            </div>
            {doc.rex.map((r, i) => (
              <div key={r.id} className="du-item">
                <div className="du-item-head"><h3>{r.type ? 'Exemple du métier' : 'Fait vécu'}</h3><Retirer quoi={`le retour d'expérience ${i + 1}`} onClick={() => update((d) => ({ rex: d.rex.filter((x) => x.id !== r.id) }))} /></div>
                <Champ long label="Ce qui s'est passé" valeur={r.faits} onChange={(faits) => majRex(r.id, { faits })} />
                <div style={{ marginTop: 12 }}><Champ label="Ce qu'on en retient" valeur={r.lecon} onChange={(lecon) => majRex(r.id, { lecon })} /></div>
                {r.type && <button type="button" className="du-link" onClick={() => majRex(r.id, { type: false })}>C'est arrivé chez nous</button>}
              </div>
            ))}
          </Bloc>
        </div>
      ),
    },
    {
      nom: 'Personnes', contenu: (
        <div className="du-stack">
          <div><h1>Qui accueillez-vous ?</h1><p className="du-lead" style={{ margin: 0 }}>Une attestation est préparée pour chaque personne. Sans nom, vous aurez une attestation vierge à photocopier.</p></div>
          <div>
            {doc.arrivants.map((a) => (
              <div key={a.id} className="du-item">
                <div className="du-item-head"><h3>{a.nom || 'Nouvelle personne'}</h3><Retirer quoi={a.nom || 'cette personne'} onClick={() => update((d) => ({ arrivants: d.arrivants.filter((x) => x.id !== a.id) }))} /></div>
                <div className="du-grid" style={{ marginTop: 10 }}>
                  <Champ label="Nom et prénom" valeur={a.nom} onChange={(nom) => majArrivant(a.id, { nom })} />
                  <Champ label="Poste ou mission" valeur={a.poste} onChange={(poste) => majArrivant(a.id, { poste })} />
                  <Liste label="Situation" valeur={a.statut} options={STATUTS.map((s) => [s, s] as const)} onChange={(statut) => majArrivant(a.id, { statut })} />
                  <Champ label="Date de l'accueil" type="date" valeur={a.date} onChange={(date) => majArrivant(a.id, { date })} />
                </div>
                <div style={{ marginTop: 14 }}><Phrases options={['Son poste présente des risques particuliers']} choisies={a.posteARisque ? ['Son poste présente des risques particuliers'] : []} onChange={(v) => majArrivant(a.id, { posteARisque: v.length > 0 })} /></div>
                {estRenforce(a) && <p className="du-hint" style={{ margin: '8px 0 0' }}>Formation renforcée à prévoir : son attestation contient une partie à remplir.</p>}
              </div>
            ))}
            <Ajout label="Ajouter une personne" exemple="Nom et prénom" onAjout={(nom) => update((d) => ({ arrivants: [...d.arrivants, { ...nouvelArrivant(), nom }] }))} />
          </div>
        </div>
      ),
    },
    {
      nom: 'Document', contenu: (
        <Final titre="Votre accueil sécurité est prêt" chemin="/accueil-securite" connecte={Boolean(session)} conseils={conseilsAccueil(doc)}
          resume={`${doc.entreprise}, version ${doc.version}. ${doc.risques.length} risques expliqués, ${questionnaire(doc).length} questions, ${doc.arrivants.length || 1} attestation${doc.arrivants.length > 1 ? 's' : ''}.`}
          principal={{ label: 'Télécharger le dossier complet', creer: pdf() }}
          autres={[{ label: 'Livret seul', creer: pdf(['livret']) }, { label: 'Questionnaire et attestations', creer: pdf(['controle']) }, { label: 'Corrigé seul', creer: pdf(['corrige']) }]}
          suite={['Faites le tour des lieux avec la personne avant de lui remettre le questionnaire.', 'Gardez le corrigé pour vous, et reprenez chaque erreur avec elle.', "Conservez l'attestation signée : c'est la preuve demandée à l'audit.", 'Refaites un accueil après un changement de poste ou une longue absence.']}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
            <button type="button" className="du-btn alt" onClick={() => update({ arrivants: [], etape: 4 })}>Accueillir quelqu'un d'autre</button>
            <button type="button" className="du-btn alt" onClick={() => update((d) => ({ version: d.version + 1, date: aujourdhui(), etape: 1 }))}>Mettre à jour le livret (version {doc.version + 1})</button>
          </div>
          <p className="du-hint" style={{ margin: '8px 0 0' }}>Téléchargez d'abord la version actuelle pour la conserver.</p>
        </Final>
      ),
    },
  ].map((e, i) => ({ ...e, manque: manques[i] }));

  return <Parcours outil="Accueil sécurité" etapes={etapes} etape={doc.etape} onAller={(etape) => update({ etape })} etat={etat} />;
}
