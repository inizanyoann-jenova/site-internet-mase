import { Document, Text, View } from '@react-pdf/renderer';
import type { Aspect, Domaine, VisiteDoc } from '../../types/chantier';
import { C, DocPage, H2, Puce, Tableau, k, nomFichier, pdfDate, pdfText, telechargerPdf } from '../pdf/kit';
import { DOMAINES } from './commun';
import { BlocSignatures, Etiquette, Infos } from './pdf';
import { ASPECTS, enEcart, observes, pointsPour } from './visite';

const ETATS = {
  conforme: { nom: 'Conforme', texte: C.green, fond: '#d5f0dc' },
  ecart: { nom: 'Écart', texte: C.red, fond: '#fde2e2' },
  non: { nom: 'Non observé', texte: C.soft, fond: '#eef1ec' },
};

function Chiffre({ valeur, nom, texte, fond }: { valeur: string; nom: string; texte: string; fond: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: fond, borderRadius: 4, padding: 9 }}>
      <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 27, lineHeight: 1.1, color: texte }}>{valeur}</Text>
      <Text style={{ color: texte, fontWeight: 600 }}>{nom}</Text>
    </View>
  );
}

export function VisiteDocument({ doc }: { doc: VisiteDoc }) {
  const points = pointsPour(doc.metier);
  const vus = observes(doc);
  const ecarts = enEcart(doc);
  const page = { titre: 'Visite de terrain', sousTitre: doc.entreprise, pied: `Visite de terrain sécurité, santé et environnement, ${doc.entreprise}`, meta: [pdfDate(doc.date), doc.lieu] };
  return (
    <Document title={`Visite de terrain, ${doc.lieu}, ${doc.entreprise}`} author={doc.entreprise} language="fr">
      <DocPage {...page}>
        <Text style={k.h1}>{pdfText(doc.lieu)}</Text>
        <Infos largeur={130} lignes={[['Date', pdfDate(doc.date)], ['Visite faite par', doc.visiteur], ['Activité observée', doc.activite], ['Personnes rencontrées', doc.rencontres]]} />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <Chiffre valeur={String(vus.length - ecarts.length)} {...ETATS.conforme} nom="Conformes" />
          <Chiffre valeur={String(ecarts.length)} {...ETATS.ecart} nom={ecarts.length > 1 ? 'Écarts' : 'Écart'} />
          <Chiffre valeur={String(points.length - vus.length)} {...ETATS.non} nom="Non observés" />
        </View>
        <H2>Points positifs</H2>
        {doc.positifs.length ? doc.positifs.map((x) => <Puce key={x}>{x}</Puce>) : <Text style={k.soft}>Aucun point positif noté.</Text>}
        <H2>Écarts et actions</H2>
        <Tableau vide="Aucun écart constaté sur les points observés." entetes={['Domaine', 'Écart constaté', 'Action', 'Responsable', 'Échéance', 'Fait le']} largeurs={[14, 30, 23, 11, 11, 11]}
          lignes={ecarts.map((x) => {
            const e = doc.ecarts[x.id];
            return [DOMAINES[x.domaine], `${e?.constat ?? ''} (Attendu : ${x.texte.charAt(0).toLowerCase()}${x.texte.slice(1)}.)`, `${e?.immediate ? 'Immédiate. ' : ''}${e?.label ?? ''}`, e?.pilote ?? '', pdfDate(e?.echeance), e?.immediate ? pdfDate(doc.date) : ''];
          })} />
        <H2>Résultats par domaine</H2>
        <Tableau entetes={['Domaine', 'Points observés', 'Conformes', 'Écarts']} largeurs={[40, 20, 20, 20]}
          lignes={(Object.keys(DOMAINES) as Domaine[]).map((d) => {
            const siens = vus.filter((x) => x.domaine === d);
            const ko = siens.filter((x) => doc.reponses[x.id] === 'ecart').length;
            return [DOMAINES[d], String(siens.length), String(siens.length - ko), String(ko)];
          })} />
      </DocPage>
      <DocPage {...page} titre="Points contrôlés">
        {(Object.keys(ASPECTS) as Aspect[]).map((a) => (
          <View key={a}>
            <H2>{ASPECTS[a].nom}</H2>
            {points.filter((x) => x.aspect === a).map((x) => {
              const e = ETATS[doc.reponses[x.id] ?? 'non'];
              return (
                <View key={x.id} style={[k.tr, { alignItems: 'center' }]} wrap={false}>
                  <Text style={[k.td, { flex: 1 }]}>{pdfText(x.texte)}</Text>
                  <View style={{ width: 84, alignItems: 'flex-start' }}><Etiquette domaine={x.domaine} /></View>
                  <View style={{ width: 74, alignItems: 'flex-start' }}><Text style={[k.badge, { color: e.texte, backgroundColor: e.fond }]}>{e.nom}</Text></View>
                </View>
              );
            })}
          </View>
        ))}
        <BlocSignatures cases={[{ role: 'La personne qui a fait la visite', nom: doc.visiteur }, { role: "Le responsable de l'équipe visitée" }]} />
      </DocPage>
    </Document>
  );
}

export function telechargerVisite(doc: VisiteDoc): Promise<void> {
  return telechargerPdf(<VisiteDocument doc={doc} />, `${nomFichier('visite-terrain', doc.date, doc.lieu, doc.entreprise)}.pdf`);
}
