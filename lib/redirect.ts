import { NextResponse } from "next/server";

/**
 * Redirects to a path on this site. The Location header stays relative, so it
 * always uses the address in the browser. Building it from `request.url` gives
 * http://0.0.0.0:3000 when the server listens on all network interfaces, and
 * the browser then blocks the redirect.
 */
export function redirectTo(path: string) {
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}
