import { Document, Text, View } from '@react-pdf/renderer';
import type { ProcedureDoc, ProcedureStatus, StepDefinition, RiskLevel } from '../../types/procedures';
import { C, DocPage, H2, Signatures, Tableau, k, nomFichier, pdfDate, pdfText, telechargerPdf } from '../pdf/kit';

const STATUTS: Record<ProcedureStatus, string> = { brouillon: 'Brouillon', valide: 'Validé', archive: 'Archivé' };
const NIVEAUX: Record<RiskLevel, { label: string; color: string; bg: string }> = {
  high: { label: 'Élevé', color: '#991b1b', bg: '#fef2f2' },
  med: { label: 'Moyen', color: '#92400e', bg: '#fefce8' },
  low: { label: 'Faible', color: '#166534', bg: '#f0fdf4' },
};

function Info({ label, valeur }: { label: string; valeur?: string }) {
  return (
    <View style={{ width: '48.5%', backgroundColor: C.paper, borderRadius: 4, padding: 8 }}>
      <Text style={{ fontSize: 8, color: C.soft }}>{label}</Text>
      <Text style={{ fontWeight: 600 }}>{valeur ? pdfText(valeur) : 'Non renseigné'}</Text>
    </View>
  );
}

function suiteOui(step: StepDefinition): string {
  if (step.routeTypeOui === 'goto' && step.routeNumOui) return `aller à l'étape ${step.routeNumOui}`;
  return step.routeTypeOui === 'end' ? 'fin' : 'étape suivante';
}

function suiteNon(step: StepDefinition): string {
  if (step.routeTypeNon === 'goto' && step.routeNumNon) return `aller à l'étape ${step.routeNumNon}`;
  return step.routeTypeNon === 'end' ? 'fin' : '';
}

/** Ignore un libellé qui ne fait que répéter « Oui » ou « Non ». */
const sansEtiquette = (texte: string | undefined, mot: string) => (texte?.trim().toLowerCase() === mot ? '' : texte);

function suiteActivite(step: StepDefinition): string {
  if (step.type !== 'activite') return '';
  if (step.routeTypeAct === 'goto' && step.routeNumAct) return `Puis aller à l'étape ${step.routeNumAct}`;
  return step.routeTypeAct === 'end' ? 'Fin de la procédure' : '';
}

function Etape({ step }: { step: StepDefinition }) {
  const decision = step.type === 'decision';
  const oui = [sansEtiquette(step.ouiLabel, 'oui'), suiteOui(step)].filter(Boolean).join(', ');
  const non = [step.nonAction || sansEtiquette(step.nonLabel, 'non'), suiteNon(step)].filter(Boolean).join(', ');
  return (
    <View style={{ flexDirection: 'row', marginBottom: 7 }} wrap={false}>
      <View style={{ width: 28, height: 28, borderRadius: decision ? 4 : 14, backgroundColor: decision ? C.amber : C.green, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
        <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 14, lineHeight: 1, color: decision ? C.ink : C.white }}>{step.num}</Text>
      </View>
      <View style={{ flex: 1, borderBottomWidth: 0.75, borderBottomColor: C.line, paddingBottom: 7 }}>
        <Text style={k.bold}>{pdfText(step.activite)}</Text>
        {decision ? (
          <>
            <Text style={{ color: '#166534' }}><Text style={k.bold}>Oui : </Text>{pdfText(oui)}</Text>
            {non ? <Text style={{ color: C.red }}><Text style={k.bold}>Non : </Text>{pdfText(non)}</Text> : null}
          </>
        ) : null}
        {suiteActivite(step) ? <Text>{suiteActivite(step)}</Text> : null}
        <Text style={{ fontSize: 8.5, color: C.soft }}>{pdfText([step.acteur, step.outil].filter(Boolean).join(', '))}</Text>
      </View>
    </View>
  );
}

export function ProcedureDocument({ doc }: { doc: ProcedureDoc }) {
  const page = {
    titre: doc.title,
    sousTitre: doc.processParent,
    meta: [[doc.reference, doc.version].filter(Boolean).join(', '), `${pdfDate(doc.documentDate)}, ${STATUTS[doc.status] ?? doc.status}`],
    pied: ['Procédure', doc.reference, doc.title].filter(Boolean).join(', '),
  };
  return (
    <Document title={`Procédure ${doc.title}`} language="fr">
      <DocPage {...page}>
        <H2>Objectif</H2>
        <Text>{pdfText(doc.objective || 'Non renseigné')}</Text>
        <H2>Cadre</H2>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 7 }}>
          <Info label="Domaine d'application" valeur={doc.domain} />
          <Info label="Responsable" valeur={doc.responsible} />
          <Info label="Documents nécessaires" valeur={doc.docsIn} />
          <Info label="Documents produits" valeur={doc.docsOut} />
        </View>
        <H2>Indicateurs de suivi</H2>
        <Text>{pdfText(doc.kpi || 'Non renseigné')}</Text>
        <H2>Risques et moyens de contrôle</H2>
        {doc.risks.length === 0 ? <Text style={k.soft}>Aucun risque renseigné.</Text> : doc.risks.map((r) => {
          const n = NIVEAUX[r.niveau];
          return (
            <View key={r.id} style={{ flexDirection: 'row', backgroundColor: n.bg, borderLeftWidth: 4, borderLeftColor: n.color, padding: 7, marginBottom: 5 }} wrap={false}>
              <View style={{ flex: 1 }}>
                <Text style={k.bold}>{pdfText(r.risque)}</Text>
                <Text style={{ fontSize: 8.5 }}>{pdfText(r.controle)}</Text>
              </View>
              <Text style={{ color: n.color, fontWeight: 700 }}>{n.label}</Text>
            </View>
          );
        })}
      </DocPage>
      <DocPage {...page}>
        <Text style={k.h1}>Déroulement</Text>
        {doc.steps.length === 0 ? <Text style={k.soft}>Aucune étape renseignée.</Text> : doc.steps.map((s) => <Etape key={s.id} step={s} />)}
        <H2>Approbation</H2>
        <Signatures cases={doc.approvers} />
        <H2>Historique des versions</H2>
        <Tableau entetes={['Version', 'Date', 'Auteur', 'Modification']} largeurs={[13, 17, 25, 45]} lignes={doc.revisions.map((r) => [r.version, pdfDate(r.date), r.auteur, r.nature])} />
      </DocPage>
    </Document>
  );
}

export function generateAndDownloadProcedurePdf(doc: ProcedureDoc): Promise<void> {
  return telechargerPdf(<ProcedureDocument doc={doc} />, `${nomFichier('procedure', doc.title, doc.reference)}.pdf`);
}
