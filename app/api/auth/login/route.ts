import { redirectTo } from "@/lib/redirect";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import { isRequestAllowedDistributed, rateLimitHash, recordRequestDistributed, requestIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const email = String(form.get("email") ?? "").trim().toLowerCase(); const password = String(form.get("password") ?? "");
    // v2 intentionally invalidates counters created by the old implementation,
    // which consumed a slot before credentials were checked.
    const ipKey = `login:v2:ip:${requestIp(request)}`;
    const emailKey = `login:v2:email:${rateLimitHash(email)}`;
    const [ipAllowed, emailAllowed] = await Promise.all([
      isRequestAllowedDistributed(ipKey, 5),
      isRequestAllowedDistributed(emailKey, 5),
    ]);
    if (!ipAllowed || !emailAllowed) return redirectTo("/login?error=rate_limited");
    const cookieStore = await cookies();
    cookieStore.getAll().filter(cookie => cookie.name.startsWith("sb-")).forEach(cookie => cookieStore.delete(cookie.name));
    const supabase = await createSupabaseServerClient();
    const { data: signIn, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      await Promise.all([
        recordRequestDistributed(ipKey, 15 * 60_000),
        recordRequestDistributed(emailKey, 15 * 60_000),
      ]);
      return redirectTo("/login?error=invalid");
    }
    const userId = signIn.user?.id;
    const admin = createSupabaseAdmin();
    const { data: member, error: memberError } = await admin.from("users").select("role,must_change_password").eq("id", userId ?? "").maybeSingle();
    if (memberError) return redirectTo("/login?error=server");
    if (!member) { await supabase.auth.signOut(); return redirectTo("/login?error=invalid"); }
    if (process.env.SUPER_ADMIN_ONLY_LOGIN === "true" && member?.role !== "superadmin") {
      await supabase.auth.signOut();
      return redirectTo("/login?error=admin_only");
    }
    if (member.role === "client" && member.must_change_password) return redirectTo("/change-password");
    return redirectTo(member.role === "superadmin" ? "/admin" : "/client/dashboard");
  } catch {
    return redirectTo("/login?error=configuration");
  }
}
