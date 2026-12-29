// Éléments PDF propres au pack chantier, posés sur le socle commun.
import { Page, Text, View } from '@react-pdf/renderer';
import type { ReactNode } from 'react';
import type { Domaine } from '../../types/chantier';
import { Bande, C, Signatures, k, pdfText } from '../pdf/kit';
import { DOMAINES } from './commun';

export const TEINTES: Record<Domaine, { fond: string; texte: string }> = {
  securite: { fond: '#fdeebf', texte: '#6b4300' },
  sante: { fond: '#dbeafe', texte: '#1e3a8a' },
  environnement: { fond: '#d5f0dc', texte: '#14532d' },
};

export function Couverture({ titre, sousTitre, entreprise, infos, note }: { titre: string; sousTitre: string; entreprise: string; infos: [string, string][]; note?: string }) {
  return (
    <Page size="A4" style={{ fontFamily: 'Barlow', color: C.ink, backgroundColor: C.white }}>
      <View style={{ backgroundColor: C.green, height: 450, padding: 48, justifyContent: 'flex-end' }}>
        <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 52, lineHeight: 1, color: C.white }}>{pdfText(titre)}</Text>
        <Text style={{ fontSize: 18, lineHeight: 1.3, color: '#d3e7d9', marginTop: 10 }}>{pdfText(sousTitre)}</Text>
      </View>
      <Bande largeur={596} hauteur={14} />
      <View style={{ padding: 48, paddingTop: 34 }}>
        <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 32, lineHeight: 1.1, marginBottom: 18 }}>{pdfText(entreprise)}</Text>
        <Infos lignes={infos} taille={11} />
        {note ? <Text style={{ fontSize: 11, lineHeight: 1.35, color: C.soft, marginTop: 14 }}>{pdfText(note)}</Text> : null}
      </View>
    </Page>
  );
}

/** Liste « intitulé : valeur » ; les valeurs vides sont omises. */
export function Infos({ lignes, taille = 9.5, largeur = 160 }: { lignes: [string, string][]; taille?: number; largeur?: number }) {
  return (
    <View>
      {lignes.filter(([, v]) => v.trim()).map(([label, valeur]) => (
        <View key={label} style={{ flexDirection: 'row', fontSize: taille, marginBottom: taille > 10 ? 7 : 4 }} wrap={false}>
          <Text style={{ width: largeur, color: C.soft }}>{pdfText(label)}</Text>
          <Text style={{ flex: 1, fontWeight: 600 }}>{pdfText(valeur)}</Text>
        </View>
      ))}
    </View>
  );
}

export function CaseACocher({ children, cochee = false, gras = false }: { children: string; cochee?: boolean; gras?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', marginBottom: 4 }} wrap={false}>
      <View style={{ width: 10, height: 10, borderWidth: 1, borderColor: C.ink, borderRadius: 1.5, marginTop: 1.5, marginRight: 7, padding: 1.5 }}>
        {cochee ? <View style={{ flex: 1, backgroundColor: C.green }} /> : null}
      </View>
      <Text style={{ flex: 1, fontWeight: gras ? 600 : 400 }}>{pdfText(children)}</Text>
    </View>
  );
}

/** Lignes vides à remplir à la main. */
export function LignesVides({ nombre }: { nombre: number }) {
  return <View>{Array.from({ length: nombre }, (_, i) => <View key={i} style={{ height: 21, borderBottomWidth: 0.75, borderBottomColor: '#9fb0a4' }} />)}</View>;
}

export function Etiquette({ domaine }: { domaine: Domaine }) {
  const t = TEINTES[domaine];
  return <Text style={[k.badge, { color: t.texte, backgroundColor: t.fond }]}>{DOMAINES[domaine]}</Text>;
}

export function Encadre({ children, couleur = C.amber, fond = '#fff8e1' }: { children: ReactNode; couleur?: string; fond?: string }) {
  return <View style={{ backgroundColor: fond, borderLeftWidth: 4, borderLeftColor: couleur, padding: 9, marginVertical: 5 }} wrap={false}>{children}</View>;
}

/** Titre, phrase et cases de signature, toujours sur la même page. */
export function BlocSignatures({ phrase, cases }: { phrase?: string; cases: Parameters<typeof Signatures>[0]['cases'] }) {
  return (
    <View wrap={false}>
      <Text style={k.h2}>Signatures</Text>
      {phrase ? <Text style={{ marginBottom: 6 }}>{pdfText(phrase)}</Text> : null}
      <Signatures cases={cases} />
    </View>
  );
}
