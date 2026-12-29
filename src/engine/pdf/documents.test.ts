// @vitest-environment node
// Produit chaque document avec des données réalistes. APERCU_PDF=<dossier> permet de les enregistrer.
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createElement, type ReactElement } from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { Packer } from 'docx';
import { describe, expect, it } from 'vitest';
import { MatricePDF } from '../../components/matrice/MatricePDF';
import { DEMO_DATA } from '../../components/matrice/demoData';
import type { ProcessDefinition } from '../../types/cartographie';
import { PROCEDURE_TEMPLATES } from '../../types/procedures';
import { AccueilDocument } from '../chantier/AccueilPdf';
import { CauserieDocument } from '../chantier/CauseriePdf';
import { PreventionDocument } from '../chantier/PreventionPdf';
import { AuditDocument } from '../chantier/AuditPdf';
import { VisiteDocument } from '../chantier/VisitePdf';
import { exempleAccueil, exempleAudit, exempleCauserie, exemplePlan, exempleVisite } from '../chantier/exemples';
import { AXIS_TEXTS, BLOCKS } from '../blocks';
import { CartographyDocument } from '../cartographie/renderCartographyPdf';
import { computeIndicators } from '../indicators';
import { MoPdfDocument } from '../modesOperatoires/renderMoPdf';
import { MO_TEMPLATES } from '../modesOperatoires/moTemplates';
import { ProcedureDocument } from '../procedures/renderProcedurePdf';
import { QUESTIONS } from '../questionnaire';
import { buildPolicyDocument } from '../renderDocx';
import { buildPdfDocument } from '../renderPdf';
import { selectBlocks } from '../selectBlocks';

const societe = { name: 'Électricité Océan', sector: 'Électricité', headcount: '12', activities: 'installation et maintenance électrique', employerName: 'Camille Payet' };
const blocs = selectBlocks(computeIndicators(QUESTIONS.map((q, i) => ({ questionId: q.id, choiceValue: q.choices[i % q.choices.length].value })), QUESTIONS), BLOCKS, AXIS_TEXTS);

const processus = (id: string, type: ProcessDefinition['type'], name: string, plus: Partial<ProcessDefinition> = {}): ProcessDefinition =>
  ({ id, type, name, pilotName: 'Camille Payet', pilotRole: 'Direction', ...plus });
const carte = [
  processus('1', 'pilotage', 'Direction et stratégie'), processus('2', 'pilotage', 'Amélioration continue SSE'),
  processus('3', 'realisation', 'Commercial et devis', { inputElement: 'Demande', outputElement: 'Commande' }),
  processus('4', 'realisation', 'Préparation du chantier', { afterProcessId: '3', outputElement: 'Dossier' }),
  processus('5', 'realisation', 'Travaux et installation', { afterProcessId: '4', outputElement: 'Réception' }),
  processus('6', 'support', 'Ressources humaines'), processus('7', 'support', 'Achats et matériel'), processus('8', 'support', 'Parc et véhicules'),
];

async function enregistrer(nom: string, contenu: Buffer) {
  const dossier = process.env.APERCU_PDF;
  if (dossier && existsSync(dossier)) await writeFile(`${dossier}/${nom}`, contenu);
}

const documents: [string, ReactElement][] = [
  ['politique', buildPdfDocument(blocs, societe)],
  ['procedure', createElement(ProcedureDocument, { doc: PROCEDURE_TEMPLATES[0].doc })],
  ['mode-operatoire', createElement(MoPdfDocument, { mo: MO_TEMPLATES[0].mo })],
  ['cartographie', createElement(CartographyDocument, { processes: carte, companyName: societe.name, sector: societe.sector, headcount: 12, sseManagerName: 'Camille Payet', sseManagerRole: 'Responsable SSE', documentDate: '2026-12-29' })],
  ['accueil-securite', createElement(AccueilDocument, { doc: exempleAccueil() })],
  ['causerie', createElement(CauserieDocument, { doc: exempleCauserie() })],
  ['visite-terrain', createElement(VisiteDocument, { doc: exempleVisite() })],
  ['plan-de-prevention', createElement(PreventionDocument, { doc: exemplePlan() })],
  ['audit-a-blanc', createElement(AuditDocument, { doc: exempleAudit() })],
  ['matrice', createElement(MatricePDF, { data: DEMO_DATA })],
];

describe('documents téléchargeables', () => {
  it.each(documents)('produit le PDF %s', async (nom, document) => {
    const pdf = await renderToBuffer(document as never);
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    await enregistrer(`${nom}.pdf`, pdf);
  }, 20000);

  it('produit la politique au format Word', async () => {
    const docx = await Packer.toBuffer(buildPolicyDocument(blocs, societe));
    expect(docx.subarray(0, 2).toString()).toBe('PK');
    await enregistrer('politique.docx', docx);
  });
});
