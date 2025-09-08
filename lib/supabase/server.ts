import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
<<<<<<< HEAD
export async function createClient() {
  const cookieStore = await cookies()
=======

export function createClient() {
  const cookieStore = cookies()

>>>>>>> bb0591a6cc32f9a90996a3f1365b2d94aa5b9c73
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  )
<<<<<<< HEAD
}
=======
}


>>>>>>> bb0591a6cc32f9a90996a3f1365b2d94aa5b9c73
