// @vitest-environment node
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { describe, expect, it } from 'vitest';
import type { DuerpDoc, LieuId, MetierId } from '../../types/duerp';
import { pdfText } from '../pdf/kit';
import { nouveauDuerp, nouvelleUnite, pointsManquants, risqueDepuisModele, scoreResiduel } from './duerp';
import { LIEUX, LIEUX_PAR_METIER, RISQUES, risquesPour } from './library';
import { DuerpDocument } from './renderDuerpPdf';
import { getNiveau } from './scoring';

function exemple(): DuerpDoc {
  const doc = { ...nouveauDuerp(), entreprise: 'Électricité Océan', metier: 'electricite' as MetierId, effectif: '12', responsable: 'Camille Payet', participants: 'CSE et chefs de chantier', adresse: '12 rue des Artisans, Saint-Denis' };
  doc.unites = (['client', 'chantier', 'route', 'bureau'] as LieuId[]).map((l) => ({ ...nouvelleUnite(l), effectif: 3 }));
  doc.risques = doc.unites.flatMap((u) => risquesPour(u.lieu, doc.metier).slice(0, 7).map((m, i) => ({
    ...risqueDepuisModele(m, u.id), evalue: true, mesures: m.mesures.slice(0, i % 4),
    action: { label: m.actions[0], pilote: 'Camille Payet', echeance: '2027-03-31' },
  })));
  return doc;
}

describe('Document Unique', () => {
  it('propose des risques pour chaque lieu de chaque métier', () => {
    for (const [metier, lieux] of Object.entries(LIEUX_PAR_METIER)) {
      for (const lieu of lieux) expect(risquesPour(lieu, metier as MetierId).length, `${metier}/${lieu}`).toBeGreaterThan(1);
    }
    expect(new Set(RISQUES.map((r) => r.id)).size).toBe(RISQUES.length);
    expect(Object.keys(LIEUX).every((l) => RISQUES.some((r) => r.lieux.includes(l as LieuId)))).toBe(true);
  });

  it('réserve les risques spécifiques aux bons métiers', () => {
    expect(risquesPour('chantier', 'btp').some((r) => r.id === 'ensevelissement')).toBe(true);
    expect(risquesPour('chantier', 'electricite').some((r) => r.id === 'ensevelissement')).toBe(false);
  });

  it('réduit la note selon les protections en place', () => {
    const r = risqueDepuisModele(RISQUES.find((x) => x.id === 'hauteur')!, 'u');
    expect(scoreResiduel(r)).toBe(12);
    expect(scoreResiduel({ ...r, mesures: [{ type: 'epc', label: 'a' }, { type: 'orga', label: 'b' }, { type: 'epi', label: 'c' }] })).toBe(4);
    expect([4, 5, 9, 13].map((s) => getNiveau(s).id)).toEqual(['acceptable', 'surveiller', 'action', 'inacceptable']);
  });

  it('signale ce qui manque avant le document final', () => {
    expect(pointsManquants(nouveauDuerp()).map((p) => p.etape)).toEqual([0, 1]);
    const doc = exemple();
    expect(pointsManquants(doc)).toEqual([]);
    doc.risques[0] = { ...doc.risques[0], evalue: false };
    expect(pointsManquants(doc).map((p) => p.etape)).toEqual([3]);
    doc.risques[0] = { ...doc.risques[0], evalue: true, mesures: [], action: undefined };
    expect(pointsManquants(doc).map((p) => p.etape)).toEqual([4]);
  });

  it('remplace les symboles absents de la police', () => {
    expect(pdfText('A → B ≥ 3 ✅')).toBe('A > B >= 3 ');
  });

  it('produit un PDF', async () => {
    const pdf = await renderToBuffer(createElement(DuerpDocument, { doc: exemple() }) as never);
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    const dossier = process.env.APERCU_PDF;
    if (dossier && existsSync(dossier)) await writeFile(`${dossier}/duerp.pdf`, pdf);
  }, 20000);
});
