import { type NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

if (typeof WebSocket === "undefined") {
  (global as any).WebSocket = class {};
}

const DEFAULT_SUPABASE_URL = "https://wcmpnvhkmiraclcvddnx.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndjbXBudmhrbWlyYWNsY3ZkZG54Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5MzgzNDksImV4cCI6MjExMTUxNDM0OX0.zNPwBiOjFFK9HgrIrqNW-QfTFWuqkJ3Afb4-JvbQwKE";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  const errorParam = searchParams.get("error_description") || searchParams.get("error");

  // Robust origin detection for Vercel edge/serverless reverse proxies
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost || request.headers.get("host");
  const isLocal = !host || host.includes("localhost") || host.includes("127.0.0.1");
  const origin = isLocal ? `http://${host || "localhost:3000"}` : `https://${host}`;

  const redirectTarget = next.startsWith("/") ? `${origin}${next}` : next;
  const redirectUrl = new URL(redirectTarget);

  if (errorParam) {
    redirectUrl.searchParams.set("auth_error", errorParam);
    return NextResponse.redirect(redirectUrl);
  }

  if (code) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

    let response = NextResponse.redirect(redirectUrl);

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    });

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data?.session) {
      return response;
    }

    if (error) {
      console.error("Server exchangeCodeForSession error:", error.message);
      redirectUrl.searchParams.set("auth_error", error.message);
      return NextResponse.redirect(redirectUrl);
    }
  }

  return NextResponse.redirect(redirectUrl);
}
