import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

// /api/cron is called by Vercel's scheduler with its own secret, not a login.
// /welcome is the public website; a visitor who is not signed in sees it at "/".
const PUBLIC_PATHS = ["/login", "/auth", "/api/cron", "/welcome", "/soon"];

// How long the sign-in check may wait for the database before the page says it is unavailable.
const CHECK_MS = 6000;
const UNAVAILABLE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Menab</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a0a;color:#f5f5f5;font-family:Rubik,system-ui,sans-serif}main{max-width:420px;padding:24px;display:flex;flex-direction:column;gap:12px}h1{font-size:22px;margin:0}p{margin:0;color:#a3a3a3;line-height:1.5}a{align-self:flex-start;margin-top:8px;padding:10px 16px;border-radius:8px;background:#f5f5f5;color:#0a0a0a;text-decoration:none;font-weight:500}</style></head>
<body><main><h1>Menab is not reachable right now</h1><p>The database did not answer. Your work is safe. Try again in a minute.</p><p dir="rtl" lang="ar">مِناب ما يقدر يوصل لقاعدة البيانات الحين. شغلك محفوظ. جرّب بعد دقيقة.</p><a href="">Try again</a></main></body></html>`;

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Do not run code between createServerClient and getClaims.
  // If the database does not answer within a few seconds (paused, waking up or down), say so
  // plainly instead of letting the page hang until Vercel gives up.
  const claims = await Promise.race([supabase.auth.getClaims(), new Promise<"slow">((r) => setTimeout(() => r("slow"), CHECK_MS))]);
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + "/"));
  if (claims === "slow") {
    if (isPublic || path === "/") return response;
    if (path.startsWith("/api/") || path.startsWith("/media/") || /^\/p\/[^/]+\/[a-z]+$/.test(path)) return NextResponse.json({ error: "Menab cannot reach its database right now. Try again in a minute." }, { status: 503 });
    return new NextResponse(UNAVAILABLE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Retry-After": "30", "Cache-Control": "no-store" } });
  }
  const signedIn = Boolean(claims.data?.claims?.sub);

  if (!signedIn && path === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/welcome";
    const rewrite = NextResponse.rewrite(url);
    response.cookies.getAll().forEach((c) => rewrite.cookies.set(c));
    return rewrite;
  }
  if (!signedIn && !isPublic) {
    // The AI endpoints answer a plain "log in" instead of sending back the login page.
    const isEndpoint = path.startsWith("/api/") || /^\/p\/[^/]+\/(brief|voice|creative|documents|look|frames|generate|preprod)$/.test(path);
    if (isEndpoint) return NextResponse.json({ error: "Log in again." }, { status: 401 });
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = path === "/start" ? "?next=/start" : "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}
