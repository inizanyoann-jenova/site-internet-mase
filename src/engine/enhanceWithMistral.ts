import { supabase } from '../lib/supabase';
import type { CompanyInfo, Indicators, SelectedBlock } from './types';

/**
 * Personnalise les blocs sélectionnés selon le contexte de l'entreprise.
 * L'appel à Mistral se fait dans l'Edge Function `enhance-policy` : la clé reste côté serveur.
 * Retourne les blocs dans le même ordre ; un bloc absent de la réponse garde son texte d'origine.
 */
export async function enhanceWithMistral(
  blocks: SelectedBlock[],
  company: CompanyInfo,
  indicators: Indicators,
): Promise<SelectedBlock[]> {
  const { data, error } = await supabase.functions.invoke('enhance-policy', {
    body: { blocks, company, maturity: indicators.maturity },
  });
  if (error) throw new Error("La personnalisation par l'IA a échoué. Réessayez dans un instant.");

  const enhanced: { index: number; text: string }[] = Array.isArray(data?.blocks) ? data.blocks : [];
  return blocks.map((original, i) => {
    const match = enhanced.find((b) => b.index === i);
    return match?.text ? { ...original, text: match.text } : original;
  });
}
