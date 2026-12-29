// Mise en page commune à tous les PDF de la plateforme.
import type { ReactElement, ReactNode } from 'react';
import { Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer';
import { registerFonts } from './fonts';

registerFonts();

export const C = {
  green: '#14532d', greenSoft: '#e8f1ea', amber: '#f5b301', ink: '#10241a', soft: '#52655a',
  line: '#d5ddd6', paper: '#f3f5ef', white: '#ffffff', red: '#991b1b',
};

const REMPLACEMENTS: [RegExp, string][] = [
  [/[→➜]/g, '>'], [/[↕↔]/g, '-'], [/≥/g, '>='], [/≤/g, '<='], [/[\u202f\u2007]/g, '\u00a0'], [/\u2011/g, '-'],
  // Espaces insécables du français : pas de « ? » ni de « % » seul en début de ligne.
  [/ (?=[?!:;%»])/g, '\u00a0'], [/« /g, '«\u00a0'],
  [/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ''],
];

/** Remplace les symboles absents de la police, qui sortiraient sinon en caractères illisibles. */
export function pdfText(texte: string): string {
  return REMPLACEMENTS.reduce((t, [de, vers]) => t.replace(de, vers), texte);
}

export function pdfDate(iso: string | undefined): string {
  const [y, m, d] = (iso ?? '').slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return iso ?? '';
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

export const k = StyleSheet.create({
  page: { paddingTop: 74, paddingBottom: 46, paddingHorizontal: 34, fontFamily: 'Barlow', fontSize: 9.5, color: C.ink },
  // Pas d'interligne sur la page : react-pdf le remultiplie à chaque recalcul, ce qui fait disparaître le numéro de page.
  corps: { fontSize: 9.5, lineHeight: 1.35 },
  head: { position: 'absolute', top: 0, left: 0, right: 0, height: 52, backgroundColor: C.green, paddingHorizontal: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headTitle: { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 17, color: C.white, lineHeight: 1.1 },
  headSub: { fontSize: 8.5, lineHeight: 1.35, marginTop: 1.5, color: '#d3e7d9' },
  headMeta: { fontSize: 8.5, lineHeight: 1.35, color: C.white, textAlign: 'right' },
  foot: { position: 'absolute', bottom: 16, height: 18, lineHeight: 1.1, left: 34, right: 34, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 0.75, borderTopColor: C.line, paddingTop: 6, fontSize: 8, color: C.soft },
  numero: { position: 'absolute', bottom: 17, right: 34, width: 90, height: 11, textAlign: 'right', fontSize: 8, color: C.soft },
  h1: { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 24, lineHeight: 1.1, marginBottom: 8 },
  h2: { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 14.5, lineHeight: 1.15, color: C.green, marginTop: 13, marginBottom: 6 },
  soft: { color: C.soft },
  bold: { fontWeight: 700 },
  th: { flexDirection: 'row', backgroundColor: C.ink, color: C.white, fontWeight: 600, fontSize: 8.5 },
  tr: { flexDirection: 'row', borderBottomWidth: 0.75, borderBottomColor: C.line },
  td: { paddingHorizontal: 6, paddingVertical: 5 },
  badge: { borderRadius: 3, paddingHorizontal: 5, paddingVertical: 1.5, fontSize: 8, lineHeight: 1.1, fontWeight: 700 },
  bulletRow: { flexDirection: 'row', marginBottom: 3 },
  bullet: { width: 4, height: 4, backgroundColor: C.amber, marginTop: 4.5, marginRight: 7 },
});

/** Bande oblique de signalisation. */
export function Bande({ largeur, hauteur = 6 }: { largeur: number; hauteur?: number }) {
  const pas = 12;
  return (
    <View style={{ height: hauteur, width: largeur, backgroundColor: C.amber, flexDirection: 'row', overflow: 'hidden' }}>
      {Array.from({ length: Math.ceil(largeur / (pas * 2)) }, (_, i) => (
        <View key={i} style={{ width: pas, height: hauteur, marginRight: pas, backgroundColor: C.ink, transform: 'skewX(-35deg)' }} />
      ))}
    </View>
  );
}

interface DocPageProps {
  titre: string;
  sousTitre?: string;
  meta?: string[];
  pied: string;
  orientation?: 'portrait' | 'landscape';
  children: ReactNode;
}

/** Page A4 avec en-tête, pied de page et numérotation répétés. */
export function DocPage({ titre, sousTitre, meta = [], pied, orientation = 'portrait', children }: DocPageProps) {
  return (
    <Page size="A4" orientation={orientation} style={k.page}>
      <View style={k.head} fixed>
        <View style={{ flex: 1, paddingRight: 16 }}>
          <Text style={k.headTitle}>{pdfText(titre)}</Text>
          {sousTitre ? <Text style={k.headSub}>{pdfText(sousTitre)}</Text> : null}
        </View>
        <View>{meta.map((m) => <Text key={m} style={k.headMeta}>{pdfText(m)}</Text>)}</View>
      </View>
      <View style={{ position: 'absolute', top: 52, left: 0 }} fixed><Bande largeur={orientation === 'portrait' ? 596 : 842} hauteur={4} /></View>
      <View style={k.foot} fixed><Text>{pdfText(pied)}</Text></View>
      <Text style={k.numero} fixed render={({ pageNumber, totalPages }) => `Page ${pageNumber} sur ${totalPages}`} />
      <View style={k.corps}>{children}</View>
    </Page>
  );
}

export function H2({ children }: { children: string }) {
  return <Text style={k.h2} minPresenceAhead={50}>{pdfText(children)}</Text>;
}

export function Puce({ children }: { children: string }) {
  return (
    <View style={k.bulletRow} wrap={false}>
      <View style={k.bullet} />
      <Text style={{ flex: 1 }}>{pdfText(children)}</Text>
    </View>
  );
}

/** Tableau simple ; `largeurs` en pourcentage. L'en-tête reste avec la première ligne. */
export function Tableau({ entetes, largeurs, lignes, vide = 'Aucune information renseignée.' }: { entetes: string[]; largeurs: number[]; lignes: string[][]; vide?: string }) {
  if (lignes.length === 0) return <Text style={k.soft}>{vide}</Text>;
  return (
    <View>
      <View style={k.th} fixed>
        {entetes.map((e, i) => <Text key={e} style={[k.td, { width: `${largeurs[i]}%` }]}>{e}</Text>)}
      </View>
      {lignes.map((ligne, n) => (
        <View key={n} style={k.tr} wrap={false}>
          {ligne.map((c, i) => <Text key={i} style={[k.td, { width: `${largeurs[i]}%` }]}>{pdfText(c)}</Text>)}
        </View>
      ))}
    </View>
  );
}

export function Signatures({ cases }: { cases: { role: string; nom?: string; date?: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} wrap={false}>
      {cases.map((c, i) => (
        <View key={i} style={{ flexGrow: 1, flexBasis: 150, height: 86, borderWidth: 0.75, borderColor: C.line, borderRadius: 4, padding: 8 }}>
          <Text style={{ fontWeight: 700 }}>{pdfText(c.role)}</Text>
          <Text>{pdfText(c.nom ?? '')}</Text>
          <Text style={{ fontSize: 8, color: C.soft, marginTop: 2 }}>{c.date ? `Le ${pdfDate(c.date)}` : 'Date et signature :'}</Text>
        </View>
      ))}
    </View>
  );
}

export function nomFichier(...parties: string[]): string {
  return parties
    .map((p) => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''))
    .filter(Boolean)
    .join('-');
}

export async function telechargerPdf(document: ReactElement, fichier: string): Promise<void> {
  const blob = await pdf(document as Parameters<typeof pdf>[0]).toBlob();
  const { saveAs } = await import('file-saver');
  saveAs(blob, fichier);
}
