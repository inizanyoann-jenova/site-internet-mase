# Remettre CertifMASE en route sur un nouveau projet Supabase

Compte à utiliser : `inizanyoann-jenova`.

1. **Créer le projet** sur https://supabase.com/dashboard (offre gratuite, région en Europe). Garder le mot de passe de la base pour soi.
2. **Créer les tables** : SQL Editor → New query → coller tout `installation-complete.sql` → Run. Une seule fois, sur un projet vide.
3. **Connexion Google** :
   - Authentication → Providers → Google : reprendre l'identifiant et le secret du client OAuth de Google Cloud.
   - Dans Google Cloud, ajouter l'URI de redirection `https://<ID-DU-PROJET>.supabase.co/auth/v1/callback`.
   - Authentication → URL Configuration : Site URL `https://site-internet-mase.vercel.app`, Redirect URLs `https://site-internet-mase.vercel.app/**` et `http://localhost:5173/**`.
4. **Vercel** (projet `certifmase`) : mettre à jour `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (clé publique, jamais `service_role`), supprimer `VITE_MISTRAL_API_KEY`, puis redéployer. Faire de même dans `.env.local`.
5. **Fonctions IA** : créer une clé Mistral et l'ajouter comme secret `MISTRAL_API_KEY` dans Edge Functions → Secrets, puis déployer les fonctions de `supabase/functions`.
6. **Vérifier** : se connecter, ouvrir le tableau de bord, enregistrer une donnée et recharger la page.

Stripe et Resend (e-mails) ne sont pas nécessaires tant que les paiements sont suspendus.

