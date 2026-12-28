/**
 * Page scripts never need the login cookie, so it is hidden from them. A
 * stolen script therefore cannot read it. `secure` stays off for local HTTP.
 */
export const AUTH_COOKIE = {
  path: "/",
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false,
};
