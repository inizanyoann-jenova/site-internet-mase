import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('../../lib/supabase', () => ({ supabase: { functions: { invoke } } }));

import { enhanceWithMistral } from '../enhanceWithMistral';
import type { Indicators, SelectedBlock } from '../types';

const blocks = [
  { section: 'intro', text: 'A' },
  { section: 'engagements', text: 'B' },
] as unknown as SelectedBlock[];
const company = { name: 'ACME', sector: 'BTP', headcount: '10', activities: 'x', employerName: 'y' };
const indicators = { maturity: 0.5 } as unknown as Indicators;

describe('enhanceWithMistral', () => {
  beforeEach(() => invoke.mockReset());

  it("passe par la fonction serveur et conserve l'original si un bloc manque", async () => {
    invoke.mockResolvedValue({ data: { blocks: [{ index: 1, section: 'autre', text: 'B2' }] }, error: null });
    const result = await enhanceWithMistral(blocks, company, indicators);
    expect(invoke).toHaveBeenCalledWith('enhance-policy', { body: { blocks, company, maturity: 0.5 } });
    expect(result).toEqual([blocks[0], { ...blocks[1], text: 'B2' }]);
  });

  it("signale l'échec de la fonction serveur", async () => {
    invoke.mockResolvedValue({ data: null, error: new Error('500') });
    await expect(enhanceWithMistral(blocks, company, indicators)).rejects.toThrow(/échoué/);
  });
});
