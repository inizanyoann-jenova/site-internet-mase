import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from './cors.ts';

// La clé publique du site suffit à passer verify_jwt : on exige donc une vraie session,
// pour éviter que n'importe qui consomme le quota IA. Retourne une réponse 401, ou null si OK.
export async function requireUser(req: Request): Promise<Response | null> {
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '');
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: { user }, error } = await supabase.auth.getUser(jwt);
  if (!error && user) return null;
  return new Response(JSON.stringify({ error: 'Connexion requise' }), {
    status: 401,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
