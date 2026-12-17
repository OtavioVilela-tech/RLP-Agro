export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabasePublicEnv();
  return (
    url.length > 0 &&
    anonKey.length > 0 &&
    !url.includes("seu-projeto.supabase.co") &&
    !anonKey.includes("sua-anon-key")
  );
}
