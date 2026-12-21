import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeInternalPath(searchParams.get("next"));

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth_callback", origin));
}

/**
 * Aceita apenas caminhos internos ("/algo"). Bloqueia redirecionamento aberto:
 * "//site.com", "/\site.com", "@site.com", ".site.com", URLs absolutas etc.
 */
function safeInternalPath(raw: string | null): string {
  const fallback = "/dashboard";
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return fallback;
  }
  try {
    const base = "http://rlp.internal";
    const resolved = new URL(raw, base);
    if (resolved.origin !== base) return fallback;
    // Confere o caminho JÁ normalizado: "/.//site.com" vira "//site.com"
    if (resolved.pathname.startsWith("//") || resolved.pathname.includes("\\")) {
      return fallback;
    }
    return `${resolved.pathname}${resolved.search}`;
  } catch {
    return fallback;
  }
}
