import type { ReactNode } from 'react';
import { Document, Path, Svg, Text, View } from '@react-pdf/renderer';
import type { ProcessDefinition } from '../../types/cartographie';
import { C, DocPage, nomFichier, pdfDate, pdfText, telechargerPdf } from '../pdf/kit';
import { sortRealisation } from './sortRealisation';

export interface CartographyPdfProps {
  processes: ProcessDefinition[];
  companyName: string;
  sector: string;
  headcount: number;
  sseManagerName: string;
  sseManagerRole: string;
  documentDate: string;
}

const ZONES = {
  pilotage: { titre: 'Piloter', detail: 'Processus de pilotage : ils fixent le cap et contrôlent', color: '#1e40af', bg: '#eff6ff', border: '#93c5fd' },
  realisation: { titre: 'Réaliser', detail: 'Processus de réalisation : du besoin du client à sa satisfaction', color: C.green, bg: C.greenSoft, border: '#86b898' },
  support: { titre: 'Soutenir', detail: 'Processus support : ils fournissent les ressources', color: '#92400e', bg: '#fffbeb', border: '#fcd34d' },
};
type Zone = (typeof ZONES)[keyof typeof ZONES];

function Boite({ p, zone }: { p: ProcessDefinition; zone: Zone }) {
  return (
    <View style={{ backgroundColor: C.white, borderWidth: 1, borderColor: zone.border, borderTopWidth: 4, borderTopColor: zone.color, borderRadius: 3, paddingHorizontal: 9, paddingVertical: 6, minWidth: 88, maxWidth: 150 }}>
      <Text style={{ fontSize: 9.5, fontWeight: 700, textAlign: 'center', lineHeight: 1.2 }}>{pdfText(p.name)}</Text>
      {p.pilotName ? <Text style={{ fontSize: 8, color: C.soft, textAlign: 'center' }}>{pdfText(p.pilotName)}</Text> : null}
    </View>
  );
}

function Fleche({ label }: { label?: string }) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: 46 }}>
      {label ? <Text style={{ fontSize: 7, color: C.soft, textAlign: 'center', marginBottom: 2 }}>{pdfText(label)}</Text> : null}
      <Svg width={26} height={10} viewBox="0 0 26 10"><Path d="M0 4 H17 V0 L26 5 L17 10 V6 H0 Z" fill={C.amber} /></Svg>
    </View>
  );
}

function Bloc({ zone, children }: { zone: Zone; children: ReactNode }) {
  return (
    <View style={{ backgroundColor: zone.bg, borderRadius: 5, padding: 10, marginBottom: 9 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 7 }}>
        <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 16, lineHeight: 1.1, color: zone.color }}>{zone.titre}</Text>
        <Text style={{ fontSize: 8.5, color: C.soft }}>{zone.detail}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  );
}

function Client({ detail }: { detail: string }) {
  return (
    <View style={{ width: 62, backgroundColor: C.green, borderRadius: 4, paddingVertical: 14, alignItems: 'center' }}>
      <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 14, lineHeight: 1.1, color: C.white }}>Client</Text>
      <Text style={{ fontSize: 8, color: '#d3e7d9' }}>{detail}</Text>
    </View>
  );
}

export function CartographyDocument(props: CartographyPdfProps) {
  const { processes, companyName, sector, headcount, sseManagerName, sseManagerRole, documentDate } = props;
  const pilotage = processes.filter((p) => p.type === 'pilotage');
  const groupes = sortRealisation(processes);
  const support = processes.filter((p) => p.type === 'support');
  const infos: [string, string][] = [
    ['Activité', sector],
    ['Effectif', `${headcount} personne${headcount > 1 ? 's' : ''}`],
    ['Responsable SSE', [sseManagerName, sseManagerRole].filter(Boolean).join(', ')],
  ];
  const vide = <Text style={{ color: C.soft }}>Aucun processus renseigné.</Text>;

  return (
    <Document title={`Cartographie des processus, ${companyName}`} author={companyName} language="fr">
      <DocPage orientation="landscape" titre="Cartographie des processus" sousTitre={companyName} meta={[pdfDate(documentDate)]} pied={`Cartographie des processus, ${companyName}`}>
        <View style={{ flexDirection: 'row', gap: 30, marginBottom: 11 }}>
          {infos.map(([label, valeur]) => (
            <View key={label}><Text style={{ fontSize: 8, color: C.soft }}>{label}</Text><Text style={{ fontWeight: 600 }}>{pdfText(valeur)}</Text></View>
          ))}
        </View>
        <Bloc zone={ZONES.pilotage}>{pilotage.length ? pilotage.map((p) => <Boite key={p.id} p={p} zone={ZONES.pilotage} />) : vide}</Bloc>
        <Bloc zone={ZONES.realisation}>
          <Client detail="Besoins" />
          <Fleche label={groupes[0]?.[0]?.inputElement} />
          {groupes.length ? groupes.map((g, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ gap: 5 }}>{g.map((p) => <Boite key={p.id} p={p} zone={ZONES.realisation} />)}</View>
              <Fleche label={g[0]?.outputElement} />
            </View>
          )) : vide}
          <Client detail="Satisfaction" />
        </Bloc>
        <Bloc zone={ZONES.support}>{support.length ? support.map((p) => <Boite key={p.id} p={p} zone={ZONES.support} />) : vide}</Bloc>
      </DocPage>
    </Document>
  );
}

export function generateAndDownloadCartographyPdf(props: CartographyPdfProps): Promise<void> {
  return telechargerPdf(<CartographyDocument {...props} />, `${nomFichier('cartographie-processus', props.companyName)}.pdf`);
}
