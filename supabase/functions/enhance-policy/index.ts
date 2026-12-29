// Personnalise les blocs de la politique SSE avec Mistral.
// La clé reste côté serveur : elle ne doit jamais être exposée via une variable VITE_*.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const MAX_BODY_CHARS = 60_000;

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

interface Payload {
  blocks: { section: string; text: string }[];
  company: { name: string; sector: string; headcount: string; activities: string; employerName: string };
  maturity: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    // Réservé aux utilisateurs connectés, pour éviter l'usage libre du quota IA
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '');
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: { user }, error: authError } = await supabase.auth.getUser(jwt);
    if (authError || !user) return reply({ error: 'Connexion requise' }, 401);

    const raw = await req.text();
    if (raw.length > MAX_BODY_CHARS) return reply({ error: 'Document trop volumineux' }, 413);
    const { blocks, company, maturity }: Payload = JSON.parse(raw);
    if (!Array.isArray(blocks) || blocks.length === 0 || !company) {
      return reply({ error: 'blocks et company requis' }, 400);
    }

    const apiKey = Deno.env.get('MISTRAL_API_KEY');
    if (!apiKey) throw new Error('MISTRAL_API_KEY non configuré');

    const sectionsText = blocks.map((b, i) => `[${i}|${b.section}]\n${b.text}`).join('\n\n---\n\n');
    const prompt = `Tu es un expert en systèmes de management SSE (Santé, Sécurité, Environnement).

Contexte de l'entreprise :
- Nom : ${company.name}
- Secteur : ${company.sector}
- Effectif : ${company.headcount} personnes
- Activités : ${company.activities}
- Dirigeant : ${company.employerName}
- Maturité SSE (0=faible → 1=excellente) : ${Number(maturity ?? 0).toFixed(2)}

Voici les blocs de la politique SSE à personnaliser. Chaque bloc est préfixé par [index|section].

${sectionsText}

Consignes :
- Intègre naturellement le nom de l'entreprise, le secteur et les activités là où c'est pertinent.
- Garde le même ton professionnel et la même structure (listes à tirets si présentes).
- Ne modifie pas les thèmes ni les engagements, améliore seulement la formulation pour qu'elle colle à l'entreprise.
- Réponds UNIQUEMENT avec un tableau JSON valide, un objet par bloc, dans le même ordre :
[
  { "index": 0, "section": "nom_section", "text": "texte personnalisé" },
  ...
]`;

    const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'mistral-small-latest', messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) throw new Error(`Mistral error: ${res.status}`);

    const data = await res.json();
    const content: string = data.choices?.[0]?.message?.content ?? '';
    const match = content.match(/\[[\s\S]*\]/);
    if (!match) throw new Error('Réponse Mistral invalide — JSON non trouvé');

    return reply({ blocks: JSON.parse(match[0]) });
  } catch (err) {
    return reply({ error: err instanceof Error ? err.message : 'Erreur' }, 500);
  }
});
