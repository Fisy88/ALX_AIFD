<<<<<<< HEAD
import { createBrowserClient } from '@supabase/ssr';
=======
import { createBrowserClient } from '@supabase/ssr'
>>>>>>> bb0591a6cc32f9a90996a3f1365b2d94aa5b9c73

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
<<<<<<< HEAD
  );
}
=======
  )
}


>>>>>>> bb0591a6cc32f9a90996a3f1365b2d94aa5b9c73
