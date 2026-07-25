import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// "/api" is excluded here because API routes do their own auth check and
// should return a JSON 401 rather than a redirect (which `fetch()` would
// otherwise follow transparently and return login-page HTML instead).
const PUBLIC_PATHS = ["/login", "/auth", "/api"];

// Refreshes the Supabase auth session on every request and redirects
// unauthenticated visitors away from protected routes. Mirrors the
// standard @supabase/ssr middleware pattern.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: { name: string; value: string; options: CookieOptions }[]
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getUser() refreshes the session token when it's near expiry. Under
  // rapid navigation (double-clicks, prefetch + click landing close
  // together) two requests can race to refresh the same single-use
  // refresh token — Supabase's rotation then rejects the second one with
  // "Invalid Refresh Token: Already Used" and throws. Left uncaught, that
  // took down the entire middleware invocation (seen as random 503s and
  // the whole app "freezing" on click). It's a benign race, not a real
  // auth failure — the other concurrent request already refreshed the
  // session and set fresh cookies, so we just let this request through
  // on its existing cookies rather than erroring the whole response.
  let user = null;
  try {
    const {
      data: { user: fetchedUser },
    } = await supabase.auth.getUser();
    user = fetchedUser;
  } catch (error) {
    console.error("middleware session refresh failed (non-fatal):", error);
  }

  const isPublic = PUBLIC_PATHS.some((p) =>
    request.nextUrl.pathname.startsWith(p)
  );

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && request.nextUrl.pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return response;
}
