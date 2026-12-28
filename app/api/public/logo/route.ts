import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { NextRequest } from "next/server";
import { resolvePublicLocation } from "@/lib/location";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 3;

// Addresses that belong to the server itself or its private network.
const blocked = new BlockList();
for (const [network, prefix] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const)
  blocked.addSubnet(network, prefix, "ipv4");
for (const [network, prefix] of [["::", 128], ["::1", 128], ["64:ff9b::", 96], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]] as const)
  blocked.addSubnet(network, prefix, "ipv6");

async function isPublicHost(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  return addresses.length > 0 && addresses.every(({ address }) => !blocked.check(address, isIP(address) === 6 ? "ipv6" : "ipv4"));
}

async function fetchLogo(source: string) {
  let url = new URL(source);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (!(await isPublicHost(url))) return null;
    const response = await fetch(url, {
      headers: { accept: "image/avif,image/webp,image/jpeg,image/png,image/*;q=0.8" },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
    });
    const next = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
    if (!next) return response;
    url = new URL(next, url);
  }
  return null;
}

async function readLimited(response: Response) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > MAX_LOGO_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// Takes a business slug, never a URL, so it only loads logos that a client saved.
export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug") || "";
  if (!/^[a-z0-9]{6,80}$/.test(slug)) return new Response("Invalid business", { status: 400 });

  try {
    const resolved = await resolvePublicLocation(createSupabaseAdmin(), slug);
    const source = resolved?.location.logo_url;
    if (!source) return new Response("Logo unavailable", { status: 404 });
    const response = await fetchLogo(source);
    if (!response?.ok || !response.body) return new Response("Logo unavailable", { status: 404 });
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) return new Response("Logo URL is not an image", { status: 415 });
    const body = await readLimited(response);
    if (!body) return new Response("Logo is too large", { status: 413 });

    return new Response(new Uint8Array(body), {
      headers: {
        "content-type": contentType,
        "cache-control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
        "x-content-type-options": "nosniff",
        // An SVG opened directly must not run scripts on this site.
        "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
      },
    });
  } catch {
    return new Response("Logo unavailable", { status: 502 });
  }
}
