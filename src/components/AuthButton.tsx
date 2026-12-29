import type { Session } from '@supabase/supabase-js';
import { goToLogin } from '../lib/login';
import { supabase } from '../lib/supabase';

interface Props {
  session: Session | null;
}

export function AuthButton({ session }: Props) {
  const signOut = async () => {
    await supabase.auth.signOut();
  };

  if (session) {
    const avatarUrl = session.user.user_metadata?.avatar_url as string | undefined;
    const name = (session.user.user_metadata?.full_name as string | undefined) ?? session.user.email;

    return (
      <div className="flex items-center gap-3">
        {avatarUrl && (
          <img src={avatarUrl} alt={name} className="h-8 w-8 rounded-full object-cover" />
        )}
        <span className="hidden text-sm text-gray-600 sm:block">{name}</span>
        <button
          onClick={signOut}
          className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 shadow-sm transition hover:bg-gray-50"
        >
          Déconnexion
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => goToLogin()}
      className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50"
    >
      Se connecter
    </button>
  );
}
