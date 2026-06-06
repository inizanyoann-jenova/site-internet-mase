// supabase/functions/_shared/searchCompanyContext.ts

export async function searchCompanyContext(
  apiKey: string,
  companyName: string,
  sector: string,
  city: string,
): Promise<string> {
  const createAgentRes = await fetch('https://api.mistral.ai/v1/agents', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'mistral-small-latest',
      name: 'company-searcher',
      instructions: "Tu es un assistant de recherche d'entreprises. Réponds toujours en français en 3 phrases maximum.",
      tools: [{ type: 'web_search' }],
    }),
  });

  if (!createAgentRes.ok) throw new Error(`Agent creation failed: ${createAgentRes.status}`);

  const agent = await createAgentRes.json();
  const agentId: string = agent.id;

  const convRes = await fetch('https://api.mistral.ai/v1/conversations', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      agent_id: agentId,
      inputs: `Cherche l'ENTREPRISE (société commerciale, PME, groupe industriel) nommée "${companyName}"${city ? ` basée à ${city}` : ''}, secteur "${sector}".

IMPORTANT : si tu trouves un terme médical, une maladie ou de la biologie, ignore-le complètement et cherche uniquement une société commerciale.

Retourne en 3 phrases maximum :
- Son activité principale
- Sa taille approximative (effectif, chiffre d'affaires si disponible)
- Ses spécificités métier (filiale de X, spécialisée en Y, certifiée Z, etc.)

Si tu ne trouves aucune entreprise commerciale correspondante, réponds uniquement : "entreprise non trouvée".`,
    }),
  });

  // Supprimer l'agent en arrière-plan — ne pas attendre
  fetch(`https://api.mistral.ai/v1/agents/${agentId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${apiKey}` },
  }).catch(() => {});

  if (!convRes.ok) throw new Error(`Conversation failed: ${convRes.status}`);

  const conv = await convRes.json();
  let text = '';
  if (conv.outputs && Array.isArray(conv.outputs)) {
    for (const output of conv.outputs) {
      if (output.type === 'message' && output.role === 'assistant') {
        if (typeof output.content === 'string') {
          text = output.content;
        } else if (Array.isArray(output.content)) {
          for (const chunk of output.content) {
            if (chunk.type === 'text') text += chunk.text ?? '';
          }
        }
      }
    }
  }

  if (!text || text.toLowerCase().includes('non trouvée') || text.toLowerCase().includes('not found')) return '';
  return text.trim();
}
