import { useContext } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Check, Plus } from 'lucide-react';
import { Ajout, Bloc, Cartes, Champ, ChoixMetier, Phrases, Retirer } from '../components/chantier/champs';
import { Final, Parcours } from '../components/chantier/Parcours';
import { SessionContext } from '../contexts/SessionContext';
import { INSPECTION, INSTRUCTIONS, INTERFERENCES, MATERIEL, MOYENS, PAR_LABELS, TRAVAUX_DANGEREUX, changerRole, conseilsPrevention, interferencesPour, manquesPrevention, nomPropre, nouveauPlan, nouvelleExterieure, nouvelleInterference, raisonsEcrit } from '../engine/chantier/prevention';
import { aujourdhui } from '../engine/duerp/duerp';
import { useBrouillon } from '../hooks/useBrouillon';
import type { EntrepriseExterieure, Interference, MesurePrevue, Par, PreventionDoc } from '../types/chantier';

const ROLES: [PreventionDoc['role'], string, string][] = [
  ['EE', 'Nous intervenons chez un client', 'Vous êtes une « entreprise extérieure »'],
  ['EU', 'Nous faisons intervenir une entreprise chez nous', "Vous êtes l'« entreprise utilisatrice »"],
];
const AMIANTE: [PreventionDoc['amiante'], string][] = [['joint', 'Documents remis et joints'], ['a-fournir', 'Pas encore reçus'], ['sans-objet', "Sans objet, confirmé par l'entreprise utilisatrice"]];
const PARS = Object.entries(PAR_LABELS) as [Par, string][];

export default function PlanPreventionPage() {
  const session = useContext(SessionContext) as Session | null;
  const { doc, update, etat } = useBrouillon('prevention', session?.user.id ?? null, nouveauPlan);
  const manques = manquesPrevention(doc);
  const raisons = raisonsEcrit(doc);

  // `entreprise` suit toujours le nom de l'entreprise qui remplit le plan.
  const maj = (f: (d: PreventionDoc) => Partial<PreventionDoc>) => update((d) => { const patch = f(d); return { ...patch, entreprise: nomPropre({ ...d, ...patch }) }; });
  const majEU = (patch: Partial<PreventionDoc['utilisatrice']>) => maj((d) => ({ utilisatrice: { ...d.utilisatrice, ...patch } }));
  const majEE = (id: string, patch: Partial<EntrepriseExterieure>) => maj((d) => ({ exterieures: d.exterieures.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  const majInter = (id: string, f: (i: Interference) => Partial<Interference>) => update((d) => ({ interferences: d.interferences.map((i) => (i.id === id ? { ...i, ...f(i) } : i)) }));
  const choisirRisque = (modeleId: string) => {
    const pris = doc.interferences.find((i) => i.modeleId === modeleId);
    if (pris?.phase && !window.confirm(`Retirer « ${pris.danger} » et ses mesures ?`)) return;
    const modele = INTERFERENCES.find((m) => m.id === modeleId)!;
    update((d) => ({ interferences: pris ? d.interferences.filter((i) => i.id !== pris.id) : [...d.interferences, nouvelleInterference(modele.danger, modele)] }));
  };
  const cartes = interferencesPour(doc.metier);
  const choisis = doc.interferences.flatMap((i) => i.modeleId ?? []);

  const etapes = [
    {
      nom: 'Entreprises', contenu: (
        <div className="du-stack">
          <div><h1>Qui travaille avec qui ?</h1><p className="du-lead" style={{ margin: 0 }}>Le plan de prévention organise les travaux d'une entreprise sur le site d'une autre. Il se remplit ensemble, avant de commencer.</p></div>
          <Cartes unique choisies={[doc.role]} onChoix={(r) => maj((d) => changerRole(d, r as PreventionDoc['role']))} cartes={ROLES.map(([id, titre, detail]) => ({ id, titre, detail }))} />
          <p className="du-info" style={{ margin: '18px 0 0' }}>Chantier de bâtiment avec un coordonnateur sécurité (SPS) ? Il faut un PPSPS, pas un plan de prévention. Simple livraison ? Il faut un protocole de sécurité.</p>
          <ChoixMetier titre={doc.role === 'EE' ? 'Quel est votre métier ?' : "Quel est le métier de l'entreprise qui intervient ?"} valeur={doc.metier} onChange={(metier) => update({ metier })} />
          <Bloc titre="Entreprise utilisatrice" aide="Celle qui occupe le site. Elle coordonne la prévention.">
            <div className="du-card du-grid">
              <Champ label="Nom" valeur={doc.utilisatrice.nom} onChange={(nom) => majEU({ nom })} />
              <Champ label="Représentée par" aide="signataire" valeur={doc.utilisatrice.representant} onChange={(representant) => majEU({ representant })} />
              <Champ label="Téléphone" type="tel" valeur={doc.utilisatrice.telephone} onChange={(telephone) => majEU({ telephone })} />
              <Champ label="Adresse du site" valeur={doc.utilisatrice.adresse} onChange={(adresse) => majEU({ adresse })} />
              <Champ label="Interlocuteur sur place" valeur={doc.utilisatrice.referent} onChange={(referent) => majEU({ referent })} />
            </div>
          </Bloc>
          <Bloc titre="Entreprises extérieures" aide="Toutes celles qui interviennent, sous-traitants compris.">
            {doc.exterieures.map((e, n) => (
              <div key={e.id} className="du-item">
                <div className="du-item-head"><h3>{e.nom || `Entreprise ${n + 1}`}</h3>{n > 0 && <Retirer quoi={e.nom || 'cette entreprise'} onClick={() => maj((d) => ({ exterieures: d.exterieures.filter((x) => x.id !== e.id) }))} />}</div>
                <div className="du-grid" style={{ marginTop: 10 }}>
                  <Champ label="Nom" valeur={e.nom} onChange={(nom) => majEE(e.id, { nom })} />
                  <Champ label="Représentée par" aide="signataire" valeur={e.representant} onChange={(representant) => majEE(e.id, { representant })} />
                  <Champ label="Téléphone" type="tel" valeur={e.telephone} onChange={(telephone) => majEE(e.id, { telephone })} />
                  <Champ label="Travaux réalisés" valeur={e.travaux} onChange={(travaux) => majEE(e.id, { travaux })} />
                  <Champ label="Nombre de personnes" type="number" min="1" valeur={e.effectif} onChange={(effectif) => majEE(e.id, { effectif })} />
                  <Champ label="Date d'arrivée" type="date" valeur={e.arrivee} onChange={(arrivee) => majEE(e.id, { arrivee })} />
                  <Champ label="Durée prévue" exemple="3 semaines" valeur={e.duree} onChange={(duree) => majEE(e.id, { duree })} />
                  <Champ label="Qui dirige l'intervention" valeur={e.chef} onChange={(chef) => majEE(e.id, { chef })} />
                  <Champ label="Sa qualification" exemple="Chef d'équipe" valeur={e.qualification} onChange={(qualification) => majEE(e.id, { qualification })} />
                  {n > 0 && <Champ label="Sous-traitante de" aide="si c'est le cas" valeur={e.sousTraitantDe} onChange={(sousTraitantDe) => majEE(e.id, { sousTraitantDe })} />}
                  <Champ label="Postes à suivi médical renforcé" aide="ou « aucun »" valeur={e.suiviRenforce} onChange={(suiviRenforce) => majEE(e.id, { suiviRenforce })} />
                </div>
              </div>
            ))}
            <button type="button" className="du-btn alt" style={{ marginTop: 14 }} onClick={() => maj((d) => ({ exterieures: [...d.exterieures, nouvelleExterieure()] }))}><Plus size={18} aria-hidden /> Ajouter une entreprise</button>
          </Bloc>
        </div>
      ),
    },
    {
      nom: 'Opération', contenu: (
        <div className="du-stack">
          <div><h1>Quels travaux ?</h1><p className="du-lead" style={{ margin: 0 }}>Les heures et les travaux dangereux disent si l'écrit est obligatoire. Dans tous les cas, il est recommandé.</p></div>
          <div className="du-card du-grid">
            <Champ label="Nature des travaux" exemple="Remplacement d'une armoire électrique" valeur={doc.operation} onChange={(operation) => update({ operation })} />
            <Champ label="Lieu précis" exemple="Atelier 2, local technique" valeur={doc.lieu} onChange={(lieu) => update({ lieu })} />
            <Champ label="Début" type="date" valeur={doc.debut} onChange={(debut) => update({ debut })} />
            <Champ label="Fin prévue" type="date" min={doc.debut} valeur={doc.fin} onChange={(fin) => update({ fin })} />
            <Champ label="Heures de travail prévues" aide="total de toutes les entreprises" type="number" min="1" valeur={doc.heures} onChange={(heures) => update({ heures })} />
            <Champ label="Horaires" exemple="7 h à 16 h, du lundi au vendredi" valeur={doc.horaires} onChange={(horaires) => update({ horaires })} />
          </div>
          <p className={raisons.length ? 'du-alert' : 'du-info'} role="status" style={{ marginBottom: 0 }}>{raisons.length ? `Plan écrit obligatoire : ${raisons.join(' ; ')}. L'entreprise utilisatrice doit aussi prévenir l'inspection du travail.` : "Pour l'instant, rien n'impose un plan écrit. Vérifiez la liste ci-dessous."}</p>
          <Bloc titre="Travaux dangereux" aide="Cochez ceux qui sont prévus. Cette liste vient de l'arrêté du 19 mars 1993.">
            <Phrases options={TRAVAUX_DANGEREUX} choisies={doc.dangereux.map((n) => TRAVAUX_DANGEREUX[n])} onChange={(v) => update({ dangereux: v.map((t) => TRAVAUX_DANGEREUX.indexOf(t)) })} />
          </Bloc>
        </div>
      ),
    },
    {
      nom: 'Inspection', contenu: (
        <div className="du-stack">
          <div><h1>L'inspection commune</h1><p className="du-lead" style={{ margin: 0 }}>Toutes les entreprises visitent les lieux ensemble, avant les travaux. Sans elle, le plan ne tient pas.</p></div>
          <div className="du-card du-grid">
            <Champ label="Date de l'inspection" type="date" valeur={doc.inspectionDate} onChange={(inspectionDate) => update({ inspectionDate })} />
            <Champ label="Personnes présentes" exemple="Nom et entreprise de chacun" valeur={doc.inspectionPresents} onChange={(inspectionPresents) => update({ inspectionPresents })} />
          </div>
          <Bloc titre="Vu ensemble" aide="Cochez seulement ce qui a été fait. Le reste apparaîtra non coché dans le plan."><Phrases options={INSPECTION} choisies={doc.inspection} onChange={(inspection) => update({ inspection })} ajout="Ajouter un point" /></Bloc>
          <Bloc titre="Documents sur l'amiante" aide="L'entreprise utilisatrice remet les dossiers techniques ou le rapport de repérage.">
            <div className="du-chips" role="radiogroup" aria-label="Documents sur l'amiante">{AMIANTE.map(([id, l]) => <button key={id} type="button" role="radio" aria-checked={doc.amiante === id} className="du-chip" onClick={() => update({ amiante: id })}>{l}</button>)}</div>
          </Bloc>
          <Bloc titre="Locaux pour les intervenants">
            <div className="du-card du-grid">
              <Champ label="Sanitaires, vestiaires, repas" exemple="Ceux du site, bâtiment A" valeur={doc.locaux} onChange={(locaux) => update({ locaux })} />
              <Champ label="Qui les entretient" exemple="L'entreprise utilisatrice" valeur={doc.entretienLocaux} onChange={(entretienLocaux) => update({ entretienLocaux })} />
            </div>
          </Bloc>
        </div>
      ),
    },
    {
      nom: 'Risques', contenu: (
        <div className="du-stack">
          <div><h1>Quels dangers naissent de la rencontre ?</h1><p className="du-lead" style={{ margin: 0 }}>Cochez les risques que chaque entreprise fait courir à l'autre. Les mesures sont proposées, avec qui les applique.</p></div>
          <Cartes choisies={choisis} onChoix={choisirRisque} cartes={[...cartes, ...INTERFERENCES.filter((m) => choisis.includes(m.id) && !cartes.includes(m))].map((m) => ({ id: m.id, titre: m.danger, detail: m.origine }))} />
          <Ajout label="Un autre risque" onAjout={(danger) => update((d) => ({ interferences: [...d.interferences, nouvelleInterference(danger)] }))} />
          {doc.interferences.length > 0 && (
            <Bloc titre="Les mesures décidées" aide="Gardez seulement celles que les entreprises acceptent d'appliquer.">
              {doc.interferences.map((i) => {
                const modele = INTERFERENCES.find((m) => m.id === i.modeleId);
                const mesures: MesurePrevue[] = [...(modele?.mesures ?? []), ...i.mesures.filter((m) => !modele?.mesures.some((x) => x.label === m.label))];
                return (
                  <div key={i.id} className="du-item">
                    <div className="du-item-head"><h3>{i.danger}</h3><Retirer quoi={i.danger} onClick={() => update((d) => ({ interferences: d.interferences.filter((x) => x.id !== i.id) }))} /></div>
                    <div style={{ margin: '10px 0 14px' }}><Champ label="Pendant quelle phase" exemple="Dépose de l'armoire, livraison du matériel" valeur={i.phase} onChange={(phase) => majInter(i.id, () => ({ phase }))} /></div>
                    {mesures.map((m) => {
                      const prise = i.mesures.find((x) => x.label === m.label);
                      return (
                        <div key={m.label} className="du-mesure">
                          <button type="button" className="du-check" aria-pressed={Boolean(prise)} onClick={() => majInter(i.id, (x) => ({ mesures: basculerMesure(x.mesures, m) }))}>{m.label}<i className="du-tick" aria-hidden>{prise && <Check size={16} />}</i></button>
                          {prise && <select className="du-input" aria-label={`Qui applique : ${m.label}`} value={prise.par} onChange={(e) => majInter(i.id, (x) => ({ mesures: x.mesures.map((y) => (y.label === m.label ? { ...y, par: e.target.value as Par } : y)) }))}>{PARS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
                        </div>
                      );
                    })}
                    <Ajout label="Ajouter une mesure" onAjout={(label) => majInter(i.id, (x) => ({ mesures: x.mesures.some((m) => m.label === label) ? x.mesures : [...x.mesures, { label, par: 'tous' }] }))} />
                  </div>
                );
              })}
            </Bloc>
          )}
          <Bloc titre="Matériel et installations"><Phrases options={MATERIEL} choisies={doc.materiel} onChange={(materiel) => update({ materiel })} ajout="Ajouter un point" /></Bloc>
          <Bloc titre="Instructions aux intervenants"><Phrases options={INSTRUCTIONS} choisies={doc.instructions} onChange={(instructions) => update({ instructions })} ajout="Ajouter une instruction" /></Bloc>
        </div>
      ),
    },
    {
      nom: 'Secours', contenu: (
        <div className="du-stack">
          <div><h1>Secours et coordination</h1><p className="du-lead" style={{ margin: 0 }}>Beaucoup de sites ont leur propre numéro d'alerte. Demandez-le pendant l'inspection.</p></div>
          <div className="du-card du-grid">
            <Champ label="Comment alerter" exemple="Poste 18 du site, puis 15 ou 112" valeur={doc.alerte} onChange={(alerte) => update({ alerte })} />
            <Champ label="Secouristes" exemple="Nom, entreprise, téléphone" valeur={doc.secouristes} onChange={(secouristes) => update({ secouristes })} />
            <Champ label="Point de rassemblement" valeur={doc.rassemblement} onChange={(rassemblement) => update({ rassemblement })} />
          </div>
          <Bloc titre="Moyens de secours"><Phrases options={MOYENS} choisies={doc.moyens} onChange={(moyens) => update({ moyens })} ajout="Ajouter un moyen" /></Bloc>
          <Bloc titre="Qui dirige et coordonne" aide="Qui donne les ordres à chaque équipe, et qui décide quand les travaux se croisent."><Champ long label="Organisation du commandement" exemple="Chaque chef d'équipe dirige ses salariés. L'interlocuteur du site coordonne et peut arrêter les travaux." valeur={doc.commandement} onChange={(commandement) => update({ commandement })} /></Bloc>
        </div>
      ),
    },
    {
      nom: 'Document', contenu: (
        <Final titre="Votre plan est prêt à être relu ensemble" chemin="/plan-de-prevention" connecte={Boolean(session)} conseils={conseilsPrevention(doc)}
          resume={`${doc.operation}, ${doc.utilisatrice.nom}. ${doc.interferences.length} risque${doc.interferences.length > 1 ? 's' : ''}, ${doc.exterieures.length + 1} signataires, version ${doc.version}.`}
          principal={{ label: 'Télécharger le plan de prévention', creer: async () => (await import('../engine/chantier/PreventionPdf')).telechargerPrevention(doc) }}
          suite={['Relisez-le avec toutes les entreprises et faites-le signer avant le début des travaux.', ...(raisons.length ? ["L'entreprise utilisatrice informe par écrit l'inspection du travail de l'ouverture des travaux."] : []), 'Présentez-le à chaque intervenant et faites signer la liste.', 'Gardez-le sur place et mettez-le à jour à chaque changement.']}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
            <button type="button" className="du-btn alt" onClick={() => update((d) => ({ version: d.version + 1, date: aujourdhui(), etape: 3 }))}>Mettre à jour (version {doc.version + 1})</button>
            <button type="button" className="du-btn alt" onClick={() => { if (window.confirm('Commencer un nouveau plan ? Celui-ci sera effacé de cet appareil. Vérifiez que vous l’avez téléchargé.')) update((d) => { const moi = d.role === 'EE' ? d.exterieures[0]?.representant : d.utilisatrice.representant; const neuf = nouveauPlan({ entreprise: d.entreprise, metier: d.metier, responsable: moi ?? '', risques: [] }); return { ...neuf, ...changerRole(neuf, d.role) }; }); }}>Commencer un nouveau plan</button>
          </div>
        </Final>
      ),
    },
  ].map((e, i) => ({ ...e, manque: manques[i] }));

  return <Parcours outil="Plan de prévention" etapes={etapes} etape={doc.etape} onAller={(etape) => update({ etape })} etat={etat} />;
}

const basculerMesure = (liste: MesurePrevue[], m: MesurePrevue) => (liste.some((x) => x.label === m.label) ? liste.filter((x) => x.label !== m.label) : [...liste, m]);
