import { Document, Text, View } from '@react-pdf/renderer';
import type { Interference, Par, PreventionDoc } from '../../types/chantier';
import { C, DocPage, H2, Puce, Tableau, k, nomFichier, pdfDate, pdfText, telechargerPdf } from '../pdf/kit';
import { BlocSignatures, CaseACocher, Couverture, Encadre, Infos } from './pdf';
import { INSPECTION, PAR_LABELS, TRAVAUX_DANGEREUX, raisonsEcrit } from './prevention';

const AMIANTE = {
  '': 'Non précisé', joint: 'Dossiers techniques ou rapport de repérage joints à ce plan',
  'sans-objet': "Sans objet : aucun document amiante requis pour ce lieu, selon l'entreprise utilisatrice", 'a-fournir': "À fournir par l'entreprise utilisatrice avant le début des travaux",
};

function LigneInterference({ i }: { i: Interference }) {
  return (
    <View style={k.tr} wrap={false}>
      <View style={[k.td, { width: '34%' }]}><Text style={k.bold}>{pdfText(i.danger)}</Text><Text style={{ fontSize: 8.5, color: C.soft }}>{pdfText(`Phase : ${i.phase}`)}</Text></View>
      <View style={[k.td, { width: '66%' }]}>
        {(['EU', 'EE', 'tous'] as Par[]).map((p) => {
          const siennes = i.mesures.filter((m) => m.par === p);
          return siennes.length ? (
            <View key={p} style={{ marginBottom: 3 }}>
              <Text style={{ fontWeight: 600, fontSize: 8.5, color: C.green }}>{PAR_LABELS[p]}</Text>
              {siennes.map((m) => <Puce key={m.label}>{m.label}</Puce>)}
            </View>
          ) : null;
        })}
      </View>
    </View>
  );
}

function LignesAVide({ entetes, largeurs, nombre }: { entetes: string[]; largeurs: number[]; nombre: number }) {
  return (
    <View wrap={false}>
      <View style={k.th}>{entetes.map((e, i) => <Text key={e} style={[k.td, { width: `${largeurs[i]}%` }]}>{e}</Text>)}</View>
      {Array.from({ length: nombre }, (_, n) => (
        <View key={n} style={[k.tr, { height: 26 }]}>{largeurs.map((l, i) => <View key={i} style={{ width: `${l}%`, borderLeftWidth: i ? 0.75 : 0, borderLeftColor: C.line }} />)}</View>
      ))}
    </View>
  );
}

export function PreventionDocument({ doc }: { doc: PreventionDoc }) {
  const u = doc.utilisatrice;
  const raisons = raisonsEcrit(doc);
  const page = { titre: 'Plan de prévention', sousTitre: doc.operation, pied: `Plan de prévention, ${u.nom}, ${doc.lieu}`, meta: [`Version ${doc.version}`, pdfDate(doc.date)] };
  return (
    <Document title={`Plan de prévention, ${doc.operation}`} author={doc.entreprise} language="fr">
      <Couverture titre="Plan de prévention" sousTitre="Travaux d'une entreprise extérieure sur un site en activité" entreprise={doc.operation}
        infos={[['Lieu', doc.lieu], ['Entreprise utilisatrice', u.nom], [doc.exterieures.length > 1 ? 'Entreprises extérieures' : 'Entreprise extérieure', doc.exterieures.map((e) => e.nom).join(', ')], ['Travaux', `Du ${pdfDate(doc.debut)} au ${pdfDate(doc.fin)}`], ['Version', `${doc.version} du ${pdfDate(doc.date)}`]]}
        note="Ce plan est arrêté en commun par les entreprises avant le début des travaux, à partir de l'inspection commune des lieux." />

      <DocPage {...page}>
        <Text style={k.h1}>1. Les entreprises</Text>
        <H2>Entreprise utilisatrice</H2>
        <Infos lignes={[['Nom', u.nom], ['Adresse', u.adresse], ['Représentée par', u.representant], ['Téléphone', u.telephone], ['Interlocuteur sur place', u.referent]]} />
        {doc.exterieures.map((e) => (
          <View key={e.id} wrap={false}>
            <H2>{`Entreprise extérieure : ${e.nom}`}</H2>
            <Infos lignes={[
              ['Représentée par', e.representant], ['Téléphone', e.telephone], ['Travaux réalisés', e.travaux], ['Sous-traitante de', e.sousTraitantDe], ["Date d'arrivée", pdfDate(e.arrivee)], ['Durée prévue', e.duree],
              ['Nombre de personnes', e.effectif], ["Dirige l'intervention", `${e.chef}, ${e.qualification}`], ['Postes à suivi médical renforcé', e.suiviRenforce || 'À préciser'],
            ]} />
          </View>
        ))}

        <Text style={[k.h1, { marginTop: 22 }]} minPresenceAhead={90}>2. L'opération</Text>
        <Infos lignes={[['Nature des travaux', doc.operation], ['Lieu', doc.lieu], ['Période', `Du ${pdfDate(doc.debut)} au ${pdfDate(doc.fin)}`], ['Horaires', doc.horaires], ['Heures prévues', `${doc.heures}, toutes entreprises confondues`]]} />
        <Encadre>
          <Text style={k.bold}>{raisons.length ? 'Plan écrit obligatoire' : "Plan écrit par choix des entreprises"}</Text>
          <Text>{raisons.length ? pdfText(`Motif : ${raisons.join(' ; ')} (article R4512-7).`) : `Moins de 400 heures et aucun travail de la liste réglementaire. L'écrit est recommandé dans tous les cas.`}</Text>
        </Encadre>
        {doc.dangereux.length ? <><H2>Travaux dangereux concernés</H2>{[...doc.dangereux].sort((a, b) => a - b).map((n) => <Puce key={n}>{`${n + 1}. ${TRAVAUX_DANGEREUX[n]}`}</Puce>)}<Text style={{ fontSize: 8, color: C.soft }}>Numérotation de l'arrêté du 19 mars 1993.</Text></> : null}

        <Text style={[k.h1, { marginTop: 22 }]} minPresenceAhead={90}>3. L'inspection commune</Text>
        <Infos lignes={[['Date', pdfDate(doc.inspectionDate)], ['Personnes présentes', doc.inspectionPresents]]} />
        <View style={{ marginTop: 6 }}>{[...INSPECTION, ...doc.inspection.filter((x) => !INSPECTION.includes(x))].map((x) => <CaseACocher key={x} cochee={doc.inspection.includes(x)}>{x}</CaseACocher>)}</View>
        <H2>Amiante</H2>
        <Text>{AMIANTE[doc.amiante]}.</Text>
        <H2>Locaux mis à disposition</H2>
        <Infos lignes={[['Sanitaires, vestiaires, repas', doc.locaux], ['Entretien assuré par', doc.entretienLocaux]]} />

        <Text style={[k.h1, { marginTop: 22 }]} minPresenceAhead={120}>4. Risques entre entreprises et mesures</Text>
        <View style={k.th}><Text style={[k.td, { width: '34%' }]}>Risque et phase dangereuse</Text><Text style={[k.td, { width: '66%' }]}>Mesures, et qui les applique</Text></View>
        {doc.interferences.map((i) => <LigneInterference key={i.id} i={i} />)}
        <View style={{ flexDirection: 'row' }} wrap={false}>
          <View style={{ width: '50%', paddingRight: 16 }}><H2>Matériel et installations</H2>{doc.materiel.map((x) => <Puce key={x}>{x}</Puce>)}</View>
          <View style={{ width: '50%' }}><H2>Instructions aux intervenants</H2>{doc.instructions.map((x) => <Puce key={x}>{x}</Puce>)}</View>
        </View>
      </DocPage>

      <DocPage {...page}>
        <Text style={k.h1}>5. Secours et coordination</Text>
        <Encadre couleur={C.red} fond="#fdecec"><Text style={k.bold}>{pdfText(`Alerter : ${doc.alerte}`)}</Text><Text>{pdfText(`Point de rassemblement : ${doc.rassemblement}`)}</Text></Encadre>
        <Infos lignes={[['Secouristes', doc.secouristes]]} />
        {doc.moyens.map((x) => <Puce key={x}>{x}</Puce>)}
        <H2>Qui dirige et coordonne</H2>
        <Text>{pdfText(doc.commandement)}</Text>
        <Text style={{ marginTop: 4 }}>L'entreprise utilisatrice coordonne les mesures de prévention. Chaque entreprise reste responsable de la protection de ses propres salariés.</Text>
        <BlocSignatures phrase="Les entreprises arrêtent ce plan d'un commun accord et s'engagent à appliquer les mesures qui les concernent."
          cases={[{ role: `Utilisatrice : ${u.nom}`, nom: u.representant }, ...doc.exterieures.map((e) => ({ role: `Extérieure : ${e.nom}`, nom: e.representant }))]} />
        <H2>Personnes informées du plan</H2>
        <Text style={{ marginBottom: 5 }}>Chaque intervenant signe après la présentation du plan, avant de commencer.</Text>
        <LignesAVide entetes={['Nom et prénom', 'Entreprise', 'Date', 'Signature']} largeurs={[34, 26, 14, 26]} nombre={8} />
      </DocPage>

      <DocPage {...page}>
        <Text style={k.h1}>Où trouver les mentions obligatoires</Text>
        <Tableau entetes={['Code du travail', 'Ce que le plan doit contenir', 'Partie']} largeurs={[18, 62, 20]} lignes={[
          ['R4511-10', "Date d'arrivée, durée, effectif, personne qui dirige l'intervention, sous-traitants", '1'],
          ['R4512-2 à R4512-5', 'Inspection commune préalable et échange des consignes et informations', '3'],
          ['R4512-6', "Analyse commune des risques d'interférence et mesures prises par chaque entreprise", '4'],
          ['R4512-8, 1°', "Phases d'activité dangereuses et moyens de prévention", '4'],
          ['R4512-8, 2°', "Adaptation du matériel et des installations, conditions d'entretien", '4'],
          ['R4512-8, 3°', 'Instructions à donner aux travailleurs', '4'],
          ['R4512-8, 4°', 'Organisation des premiers secours et dispositif du site', '5'],
          ['R4512-8, 5°', 'Participation aux travaux des autres entreprises et commandement', '5'],
          ['R4512-9', 'Postes relevant du suivi individuel renforcé', '1'],
          ['R4512-10', "Répartition des charges d'entretien des locaux mis à disposition", '3'],
          ['R4512-11', 'Dossiers techniques ou repérage amiante joints au plan', '3'],
        ]} />
        <H2>À faire en plus</H2>
        <Puce>Quand le plan écrit est obligatoire, l'entreprise utilisatrice informe par écrit l'inspection du travail de l'ouverture des travaux (R4512-12).</Puce>
        <Puce>Garder le plan disponible pendant toute la durée des travaux pour l'inspection du travail, les agents de prévention de la sécurité sociale et, le cas échéant, l'OPPBTP.</Puce>
        <Puce>Mettre le plan à jour à chaque changement : nouvelle entreprise, nouveaux salariés, nouveau matériel, nouvelle méthode.</Puce>
        <Puce>Refaire l'inspection commune si un nouveau sous-traitant intervient.</Puce>
        <H2>Mises à jour pendant les travaux</H2>
        <LignesAVide entetes={['Date', 'Changement et nouvelle mesure', 'Signatures']} largeurs={[14, 56, 30]} nombre={4} />
      </DocPage>
    </Document>
  );
}

export function telechargerPrevention(doc: PreventionDoc): Promise<void> {
  return telechargerPdf(<PreventionDocument doc={doc} />, `${nomFichier('plan-de-prevention', doc.utilisatrice.nom, doc.lieu, `v${doc.version}`)}.pdf`);
}
