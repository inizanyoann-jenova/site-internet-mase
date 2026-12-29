import { Document, Text, View } from '@react-pdf/renderer';
import type { CompanyInfo, Section, SelectedBlock } from './types';
import { DocPage, H2, Puce, Signatures, k, nomFichier, pdfText, telechargerPdf } from './pdf/kit';

const SECTION_TITLES: Record<Section, string> = {
  preambule: 'Préambule',
  principes: 'Nos principes essentiels en matière de SSE',
  engagement_securite: 'Nos engagements pour la sécurité',
  engagement_sante: 'Nos engagements pour la santé',
  engagement_environnement: "Nos engagements pour l'environnement",
  axes_prioritaires: 'Nos axes prioritaires',
  amelioration_continue: "Notre démarche d'amélioration continue",
  diffusion: 'Diffusion de la politique',
};

function fillVariables(text: string, company: CompanyInfo): string {
  const map: Record<string, string> = { ...company };
  return text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => (key in map ? map[key] : `{{${key}}}`));
}

function BlockContent({ text, company }: { text: string; company: CompanyInfo }) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  return (
    <>
      {lines.map((line, i) => {
        const contenu = fillVariables(line.replace(/^- /, ''), company);
        return line.startsWith('- ')
          ? <Puce key={i}>{contenu}</Puce>
          : <Text key={i} style={{ marginBottom: 4 }}>{pdfText(contenu)}</Text>;
      })}
    </>
  );
}

export function buildPdfDocument(blocks: SelectedBlock[], company: CompanyInfo) {
  const sections: Array<{ key: Section; texts: string[] }> = [];
  for (const block of blocks) {
    const last = sections[sections.length - 1];
    if (last?.key === block.section) last.texts.push(block.text);
    else sections.push({ key: block.section, texts: [block.text] });
  }

  return (
    <Document title={`Politique santé, sécurité et environnement, ${company.name}`} author={company.name} language="fr">
      <DocPage titre="Politique santé, sécurité et environnement" sousTitre={company.sector} meta={[company.name]} pied={`Politique SSE, ${company.name}`}>
        <Text style={k.h1}>{pdfText(company.name)}</Text>
        {sections.map(({ key, texts }) => (
          <View key={key}>
            <H2>{SECTION_TITLES[key] ?? key}</H2>
            {texts.map((text, i) => <BlockContent key={i} text={text} company={company} />)}
          </View>
        ))}
        <View wrap={false} style={{ marginTop: 18 }}>
          <Text style={{ marginBottom: 8 }}>Fait à ____________________, le ____________________</Text>
          <Signatures cases={[{ role: 'Pour la direction', nom: company.employerName }]} />
        </View>
      </DocPage>
    </Document>
  );
}

export function downloadPolicyPdf(blocks: SelectedBlock[], company: CompanyInfo): Promise<void> {
  return telechargerPdf(buildPdfDocument(blocks, company), `${nomFichier('politique-sse', company.name)}.pdf`);
}
