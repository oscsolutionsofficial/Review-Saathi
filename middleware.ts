import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { AUTH_COOKIE } from "@/lib/supabase/cookie";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const protectedPath = pathname.startsWith("/client") || pathname.startsWith("/admin");
  if (!supabaseUrl || !publishableKey) {
    if (protectedPath) return NextResponse.redirect(new URL("/login?error=configuration", request.url));
    return response;
  }
  const supabase = createServerClient(supabaseUrl, publishableKey, { cookieOptions: AUTH_COOKIE, cookies: { getAll: () => request.cookies.getAll(), setAll: (values: { name: string; value: string; options: CookieOptions }[]) => values.forEach(({ name, value, options }) => { request.cookies.set(name, value); response = NextResponse.next({ request }); response.cookies.set(name, value, options); }) } });
  // getClaims() verifies the token locally when the project uses asymmetric
  // signing keys, which removes one network call from every page open.
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (protectedPath && !userId) return NextResponse.redirect(new URL("/login", request.url));
  if (userId && pathname.startsWith("/admin")) {
    const { data: member } = await supabase.from("users").select("role").eq("id", userId).maybeSingle();
    if (member?.role !== "superadmin") return NextResponse.redirect(new URL("/client/dashboard", request.url));
  }
  if (userId && pathname.startsWith("/client")) {
    const { data: member } = await supabase.from("users").select("role,must_change_password,tenant_id,tenants(onboarding_completed,status)").eq("id", userId).maybeSingle();
    if (!member) return NextResponse.redirect(new URL("/login?error=server", request.url));
    const tenant = Array.isArray(member.tenants) ? member.tenants[0] : member.tenants;
    if (member.role !== "client") return NextResponse.redirect(new URL("/admin", request.url));
    if (tenant?.status !== "active") return NextResponse.redirect(new URL("/login?error=disabled", request.url));
    if (member.must_change_password && pathname !== "/change-password") return NextResponse.redirect(new URL("/change-password", request.url));
    if (!tenant?.onboarding_completed && pathname !== "/onboarding") return NextResponse.redirect(new URL("/onboarding", request.url));
  }
  return response;
}

export const config = { matcher: ["/client/:path*", "/admin/:path*"] };
