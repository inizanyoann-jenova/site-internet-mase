import { Document, Text, View } from '@react-pdf/renderer';
import type { CauserieDoc } from '../../types/chantier';
import { C, DocPage, H2, Puce, Tableau, k, nomFichier, pdfDate, pdfText, telechargerPdf } from '../pdf/kit';
import { getFiche } from './fiches';
import { Encadre, Etiquette, Infos, LignesVides } from './pdf';

const LARGEURS = [6, 40, 22, 32];

function Presence({ noms }: { noms: string[] }) {
  // Toujours quelques lignes libres pour les personnes non prévues.
  const lignes = [...noms, ...Array<string>(noms.length ? 3 : 14).fill('')];
  return (
    <View>
      <View style={k.th} fixed>{['', 'Nom et prénom', 'Entreprise', 'Signature'].map((e, i) => <Text key={i} style={[k.td, { width: `${LARGEURS[i]}%` }]}>{e}</Text>)}</View>
      {lignes.map((nom, i) => (
        <View key={i} style={[k.tr, { height: 30, alignItems: 'center' }]} wrap={false}>
          <Text style={[k.td, { width: `${LARGEURS[0]}%`, color: C.soft }]}>{i + 1}</Text>
          <Text style={[k.td, { width: `${LARGEURS[1]}%`, fontWeight: 600 }]}>{pdfText(nom)}</Text>
          <View style={{ width: `${LARGEURS[2]}%`, height: '100%', borderLeftWidth: 0.75, borderLeftColor: C.line }} />
          <View style={{ width: `${LARGEURS[3]}%`, height: '100%', borderLeftWidth: 0.75, borderLeftColor: C.line }} />
        </View>
      ))}
    </View>
  );
}

export function CauserieDocument({ doc }: { doc: CauserieDoc }) {
  const enjeu = getFiche(doc.themeId)?.enjeu;
  const page = { titre: 'Causerie sécurité', sousTitre: doc.entreprise, pied: `Causerie « ${doc.titre} », ${doc.entreprise}`, meta: [pdfDate(doc.date), `${doc.duree} minutes`] };
  return (
    <Document title={`Causerie sécurité, ${doc.titre}, ${doc.entreprise}`} author={doc.entreprise} language="fr">
      <DocPage {...page}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Text style={[k.h1, { flex: 1 }]}>{pdfText(doc.titre)}</Text>
          <Etiquette domaine={doc.domaine} />
        </View>
        <Infos largeur={90} lignes={[['Animée par', doc.animateur], ['Date', `${pdfDate(doc.date)}${doc.heure ? ` à ${doc.heure.replace(':', ' h ')}` : ''}`], ['Lieu', doc.lieu], ['Durée', `${doc.duree} minutes`]]} />
        {enjeu ? <Encadre><Text style={k.bold}>Pourquoi on en parle</Text><Text>{pdfText(enjeu)}</Text></Encadre> : null}
        <H2>Points à aborder</H2>
        <View style={{ fontSize: 11 }}>{doc.points.map((p) => <Puce key={p}>{p}</Puce>)}</View>
        {doc.questions.length ? <H2>Questions à poser à l'équipe</H2> : null}
        {doc.questions.map((q) => (
          <View key={q} wrap={false}><Text style={{ fontWeight: 600, marginTop: 3 }}>{pdfText(q)}</Text>{doc.remontees.length ? null : <LignesVides nombre={2} />}</View>
        ))}
        <H2>Remontées du terrain et actions</H2>
        {doc.remontees.length ? (
          <Tableau entetes={['Type', 'Ce qui a été dit', 'Action décidée', 'Responsable', 'Échéance']} largeurs={[16, 32, 26, 14, 12]}
            lignes={doc.remontees.map((r) => [r.type, r.texte, r.label || 'Aucune', r.pilote, pdfDate(r.echeance)])} />
        ) : (
          <>
            <View style={k.th}>{([['Ce qui a été dit', 40], ['Action décidée', 32], ['Responsable', 15], ['Échéance', 13]] as const).map(([t, l]) => <Text key={t} style={[k.td, { width: `${l}%` }]}>{t}</Text>)}</View>
            <LignesVides nombre={5} />
          </>
        )}
      </DocPage>
      <DocPage {...page} titre="Feuille de présence">
        <Text style={k.h1}>{pdfText(doc.titre)}</Text>
        <Text style={{ marginBottom: 8 }}>Causerie du {pdfDate(doc.date)}, animée par {pdfText(doc.animateur)}. En signant, chaque personne confirme avoir participé à l'échange.</Text>
        <Presence noms={doc.participants} />
        <View wrap={false} style={{ marginTop: 18, borderWidth: 0.75, borderColor: C.line, borderRadius: 4, padding: 8, height: 64 }}>
          <Text style={k.bold}>Signature de la personne qui anime</Text><Text>{pdfText(doc.animateur)}</Text>
        </View>
      </DocPage>
    </Document>
  );
}

export function telechargerCauserie(doc: CauserieDoc): Promise<void> {
  return telechargerPdf(<CauserieDocument doc={doc} />, `${nomFichier('causerie', doc.date, doc.titre, doc.entreprise)}.pdf`);
}
