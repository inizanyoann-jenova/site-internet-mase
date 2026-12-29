import { Document, Text, View } from '@react-pdf/renderer';
import type { AuditDoc, ReponseAudit } from '../../types/chantier';
import { C, DocPage, H2, k, nomFichier, pdfDate, pdfText, telechargerPdf } from '../pdf/kit';
import { Couverture, Encadre } from './pdf';
import { REPONSES, aTravailler, questionsDe, score, toutes } from './audit';
import { AXES, OUTILS_SITE } from './audit-questions';

const TEINTE: Record<ReponseAudit, { color: string; backgroundColor: string }> = {
  oui: { color: '#14532d', backgroundColor: '#d5f0dc' }, partiel: { color: '#6b4300', backgroundColor: '#fdeebf' }, non: { color: '#991b1b', backgroundColor: '#fde2e2' },
};
const Reponse = ({ r }: { r: ReponseAudit }) => <Text style={[k.badge, TEINTE[r]]}>{REPONSES[r]}</Text>;

function Barre({ nom, valeur }: { nom: string; valeur: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 9 }} wrap={false}>
      <Text style={{ width: 160, fontWeight: 600 }}>{nom}</Text>
      <View style={{ flex: 1, height: 13, backgroundColor: '#e3e9e4', borderRadius: 3 }}><View style={{ width: `${valeur}%`, height: 13, backgroundColor: C.green, borderRadius: 3 }} /></View>
      <Text style={{ width: 46, textAlign: 'right', fontWeight: 700 }}>{`${valeur} %`}</Text>
    </View>
  );
}

const COL = [6, 58, 21, 15];
export function AuditDocument({ doc }: { doc: AuditDoc }) {
  const total = score(toutes(doc), doc);
  const points = aTravailler(doc);
  const page = { sousTitre: doc.entreprise, pied: `Audit à blanc, ${doc.entreprise}`, meta: [pdfDate(doc.date)] };
  return (
    <Document title={`Audit à blanc, ${doc.entreprise}`} author={doc.entreprise} language="fr">
      <Couverture titre="Audit à blanc" sousTitre="Où en êtes-vous avant l'audit MASE ?" entreprise={doc.entreprise}
        infos={[['Fait par', doc.responsable], ['Date', pdfDate(doc.date)], ['Résultat', `${total} % des points prêts`], ['À travailler', `${points.length} point${points.length > 1 ? 's' : ''} sur ${toutes(doc).length}`]]}
        note="Ce document est un outil interne de préparation. Il ne remplace ni l'audit annuel du système, ni l'audit de certification, et ne garantit pas la certification." />

      <DocPage titre="Résultat" {...page}>
        <Text style={k.h1}>Vue d'ensemble</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
          <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 56, lineHeight: 1, color: C.green, width: 130 }}>{`${total} %`}</Text>
          <Text style={{ flex: 1, fontSize: 11 }}>{pdfText(`des points sont prêts, selon vos réponses.${doc.precedent ? ` Audit à blanc précédent, le ${pdfDate(doc.precedent.date)} : ${doc.precedent.score} %.` : ''}`)}</Text>
        </View>
        {AXES.map((a, i) => <Barre key={a.nom} nom={`${i + 1}. ${a.nom}`} valeur={score(questionsDe(a, doc), doc)} />)}
        <Encadre><Text style={k.bold}>Comment lire ce résultat</Text><Text>{pdfText("Les questions qui pèsent lourd dans le référentiel comptent plus. Ce pourcentage est un repère interne, pas la note officielle : l'auditeur vérifie les preuves et ce qui se passe sur le terrain.")}</Text></Encadre>

        <Text style={[k.h1, { marginTop: 20 }]} minPresenceAhead={90}>Plan d'actions</Text>
        {points.length ? (
          <>
            <Text style={{ marginBottom: 6 }}>Les actions du haut font gagner le plus de points. Complétez les noms et les dates.</Text>
            <View style={k.th} fixed>{['N°', 'Action', 'Responsable', 'Pour le'].map((e, i) => <Text key={e} style={[k.td, { width: `${COL[i]}%` }]}>{e}</Text>)}</View>
            {points.map((q, i) => (
              <View key={q.id} style={k.tr} wrap={false}>
                <Text style={[k.td, { width: `${COL[0]}%` }]}>{String(i + 1)}</Text>
                <View style={[k.td, { width: `${COL[1]}%` }]}><Text style={k.bold}>{pdfText(q.action)}</Text><Text style={{ fontSize: 8, color: C.soft }}>{`Référentiel ${q.refs}${q.outil ? `. Outil CertifMASE : ${OUTILS_SITE[q.outil].nom}` : ''}`}</Text></View>
                <Text style={[k.td, { width: `${COL[2]}%` }]}>{pdfText(doc.suivi[q.id]?.pilote ?? '')}</Text>
                <Text style={[k.td, { width: `${COL[3]}%` }]}>{pdfDate(doc.suivi[q.id]?.echeance)}</Text>
              </View>
            ))}
          </>
        ) : <Text>Aucun point à travailler selon vos réponses. Vérifiez que chaque preuve est à jour et facile à retrouver.</Text>}
      </DocPage>

      <DocPage titre="Réponses et preuves" {...page}>
        <Text style={k.h1}>Les preuves à préparer</Text>
        <Text>L'auditeur ne se contente pas d'une réponse : il demande à voir. Rassemblez ces preuves avant sa venue.</Text>
        {AXES.map((a, n) => (
          <View key={a.nom}>
            <View minPresenceAhead={70}><H2>{`${n + 1}. ${a.nom}`}</H2></View>
            {questionsDe(a, doc).filter((q) => doc.reponses[q.id]).map((q) => (
              <View key={q.id} style={[k.tr, { paddingVertical: 5 }]} wrap={false}>
                <View style={{ width: 62, alignItems: 'flex-start' }}><Reponse r={doc.reponses[q.id]} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={k.bold}>{pdfText(q.question)}</Text>
                  <Text style={{ color: C.soft }}>{pdfText(`À montrer : ${q.preuve}`)}</Text>
                </View>
                <Text style={{ width: 86, fontSize: 8, color: C.soft, textAlign: 'right' }}>{q.refs}</Text>
              </View>
            ))}
          </View>
        ))}
      </DocPage>
    </Document>
  );
}

export function telechargerAudit(doc: AuditDoc): Promise<void> {
  return telechargerPdf(<AuditDocument doc={doc} />, `${nomFichier('audit-a-blanc', doc.entreprise, doc.date)}.pdf`);
}
