import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";

import { routing } from "@/i18n/routing";

const intlMiddleware = createMiddleware(routing);

const PROTECTED_PAGE_PATHS = ["/admin", "/account", "/profile"];
const API_AUTH_PATHS = ["/api/admin", "/api/account"];

// --- Settings locale cache ---
let cachedActiveLocales: string[] | null = null;
let cacheExpiresAt = 0;
const LOCALE_CACHE_TTL = 60_000; // 60 seconds

async function getActiveLocales(): Promise<string[]> {
  if (cachedActiveLocales && Date.now() < cacheExpiresAt) {
    return cachedActiveLocales;
  }
  try {
    const res = await fetch(`${process.env.NOTES_URL}/notes/settings`, {
      cache: "no-store",
    });
    if (res.ok) {
      const settings = await res.json();
      const locales: string[] = settings.supportedLocales ?? [routing.defaultLocale];
      cachedActiveLocales = locales.includes(routing.defaultLocale)
        ? locales
        : [routing.defaultLocale, ...locales];
      cacheExpiresAt = Date.now() + LOCALE_CACHE_TTL;
      return cachedActiveLocales;
    }
  } catch {
    // Settings unavailable — allow all routing.locales as fallback
  }
  return cachedActiveLocales ?? [...routing.locales];
}

// --- Auth helpers ---
function isTokenExpired(token: string): boolean {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

function getLocaleFromPath(pathname: string): string {
  const locale = routing.locales.find(
    (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`),
  );
  return locale ?? routing.defaultLocale;
}

function stripLocale(pathname: string, locale: string): string {
  if (pathname === `/${locale}`) return "/";
  if (pathname.startsWith(`/${locale}/`))
    return pathname.slice(`/${locale}`.length);
  return pathname;
}

function isProtectedPage(pathnameWithoutLocale: string): boolean {
  return PROTECTED_PAGE_PATHS.some(
    (p) =>
      pathnameWithoutLocale === p ||
      pathnameWithoutLocale.startsWith(p + "/"),
  );
}

function isApiAuthPath(pathname: string): boolean {
  return API_AUTH_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
}

function buildUpdatedCookieHeader(request: NextRequest, setCookies: string[]): string {
  const cookieMap = new Map<string, string>();
  for (const c of request.cookies.getAll()) {
    cookieMap.set(c.name, c.value);
  }
  for (const sc of setCookies) {
    const pair = sc.split(";")[0].trim();
    const eqIdx = pair.indexOf("=");
    if (eqIdx > 0) {
      cookieMap.set(pair.slice(0, eqIdx).trim(), pair.slice(eqIdx + 1));
    }
  }
  return Array.from(cookieMap.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

async function tryRefreshAuth(
  request: NextRequest,
  redirectOnFail: () => NextResponse,
): Promise<{ setCookies: string[]; updatedCookieHeader: string } | NextResponse | null> {
  const accessToken = request.cookies.get("Authentication")?.value;
  const refreshToken = request.cookies.get("Refresh")?.value;

  if (accessToken && !isTokenExpired(accessToken)) return null;
  if (!refreshToken) return redirectOnFail();

  const refreshRes = await fetch(`${process.env.AUTH_URL}/auth/refresh`, {
    method: "POST",
    headers: {
      cookie: `Refresh=${refreshToken}`,
      "user-agent": request.headers.get("user-agent") ?? "unknown",
    },
    cache: "no-store",
  });

  if (!refreshRes.ok) {
    console.error('[auth] refresh failed', {
      status: refreshRes.status,
      path: request.nextUrl.pathname,
      ua: request.headers.get("user-agent")?.slice(0, 80),
    });
    return redirectOnFail();
  }

  const setCookies = refreshRes.headers.getSetCookie();
  return { setCookies, updatedCookieHeader: buildUpdatedCookieHeader(request, setCookies) };
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Non-auth API routes — pass through without locale handling
  if (pathname.startsWith("/api/") && !isApiAuthPath(pathname)) {
    return NextResponse.next();
  }

  // API auth routes — auth check only, no locale handling
  if (isApiAuthPath(pathname)) {
    const accessToken = request.cookies.get("Authentication")?.value;
    const refreshToken = request.cookies.get("Refresh")?.value;

    if (accessToken && !isTokenExpired(accessToken)) return NextResponse.next();
    if (!refreshToken)
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    const refreshRes = await fetch(`${process.env.AUTH_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        cookie: `Refresh=${refreshToken}`,
        "user-agent": request.headers.get("user-agent") ?? "unknown",
      },
      cache: "no-store",
    });

    if (!refreshRes.ok)
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    const setCookies = refreshRes.headers.getSetCookie();
    const updatedCookieHeader = buildUpdatedCookieHeader(request, setCookies);
    const updatedHeaders = new Headers(request.headers);
    updatedHeaders.set("cookie", updatedCookieHeader);
    const response = NextResponse.next({ request: { headers: updatedHeaders } });
    for (const c of setCookies) response.headers.append("set-cookie", c);
    return response;
  }

  // Page routes
  const locale = getLocaleFromPath(pathname);
  const pathnameWithoutLocale = stripLocale(pathname, locale);

  // Redirect to defaultLocale if requested locale is not active in Settings
  const activeLocales = await getActiveLocales();
  if (
    routing.locales.includes(locale as (typeof routing.locales)[number]) &&
    !activeLocales.includes(locale)
  ) {
    const url = request.nextUrl.clone();
    url.pathname = pathnameWithoutLocale === "/" ? "/" : pathnameWithoutLocale;
    const response = NextResponse.redirect(url);
    response.cookies.set("NEXT_LOCALE", routing.defaultLocale, { path: "/" });
    return response;
  }

  // Auth check for protected pages
  if (isProtectedPage(pathnameWithoutLocale)) {
    const loginPath =
      locale === routing.defaultLocale ? `/login` : `/${locale}/login`;

    // Prefetch requests must NOT trigger token refresh — concurrent prefetches
    // (e.g. /admin + /profile simultaneously) would race on the same refresh token,
    // causing HARD BREACH and revoking all sessions.
    //
    // Must also NOT redirect on prefetch — Next.js caches HTTP redirects from
    // prefetch responses in the router cache and follows them on actual navigation
    // without re-running middleware, causing spurious login flashes even when the
    // refresh token is valid. The real navigation re-runs middleware and refreshes.
    const isPrefetch = request.headers.get("Next-Router-Prefetch") === "1";
    if (isPrefetch) {
      return intlMiddleware(request);
    }

    const authResult = await tryRefreshAuth(request, () =>
      NextResponse.redirect(new URL(loginPath, request.url)),
    );
    if (authResult instanceof NextResponse) return authResult;

    if (authResult) {
      // Rebuild the request with refreshed cookies so that intlMiddleware forwards
      // the updated cookie header to server components via its own
      // NextResponse.next({ request: { headers } }) call. Without this, server
      // components still see the expired token, triggering a second /auth/refresh
      // with the already-rotated token → HARD BREACH → all sessions revoked.
      const updatedHeaders = new Headers(request.headers);
      updatedHeaders.set("cookie", authResult.updatedCookieHeader);
      const updatedRequest = new NextRequest(request, { headers: updatedHeaders });
      const response = intlMiddleware(updatedRequest);
      for (const c of authResult.setCookies) response.headers.append("set-cookie", c);
      return response;
    }

    return intlMiddleware(request);
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons|.*\\..*).*)",
  ],
};
