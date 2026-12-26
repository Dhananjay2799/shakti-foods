import { NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import {
  getEcowareAliasRedirectUrl,
  getShaktiLegacyRedirectUrl,
  isCompanyHostname
} from "@/lib/storefront-hosts";
import {
  ECOWARE_STOREFRONT,
  getStorefrontPageUrl
} from "@/lib/storefront-config";

const ECOWARE_HOSTS = new Set([
  "simpliecoware.vercel.app",
  "www.simpliecoware.com",
  "simpliecoware.com",
]);

// Shakti Foods' public addresses (not previews or localhost, where
// /ecoware is how the Ecoware pages are opened during development).
const SHAKTI_PUBLIC_HOSTS = new Set(["shaktifoodsus.com", "www.shaktifoodsus.com"]);

// Simpli Ecoware pages that Google has tried on the Shakti Foods address.
const ECOWARE_ONLY_PATHS = new Set(["/sustainability", "/sample-requests"]);

/*
 * Simpli Ecoware addresses are clean (simpliecoware.com/products), and the
 * pages live in app/ecoware (route /ecoware/products). Paths that are never
 * Ecoware pages, so they are never mapped: API, admin, sign-in, Next.js
 * files, and the files in public/ (keep in sync with its folders).
 */
const NON_PAGE_PREFIXES = [
  "/api",
  "/admin",
  "/auth",
  "/_next",
  "/images",
  "/icons",
  "/videos",
  "/nature",
];

function startsWithAny(pathname, prefixes) {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isEcowareRoute(pathname) {
  return pathname === "/ecoware" || pathname.startsWith("/ecoware/");
}

/** "/ecoware/products" -> "/products", "/ecoware" -> "/". */
function cleanEcowarePath(pathname) {
  return pathname === "/ecoware" ? "/" : pathname.slice("/ecoware".length);
}

/** "/products" -> "/ecoware/products", "/" -> "/ecoware". */
function ecowareRouteFor(pathname) {
  return pathname === "/" ? "/ecoware" : `/ecoware${pathname}`;
}

/*
 * /wholesale/quote?token=... is the page where a customer answers a quote
 * (app/wholesale/quote, both stores). Without a token, on the Ecoware site,
 * /wholesale/quote is the Ecoware wholesale inquiry form.
 */
function isQuoteResponse(request) {
  return (
    request.nextUrl.pathname === "/wholesale/quote" &&
    request.nextUrl.searchParams.has("token")
  );
}

function isReadRequest(request) {
  return request.method === "GET" || request.method === "HEAD";
}

/*
 * Previews and localhost have no Ecoware domain: the Ecoware pages are
 * opened at /ecoware/... there. Their links are clean ("/products"), so a
 * click from an Ecoware page would land on the Shakti Foods page. When the
 * page the click came from (Referer, same host) is an Ecoware page, send the
 * request to the Ecoware route instead. Typed addresses (no Referer) and
 * clicks from Shakti pages are untouched.
 */
function ecowareRouteForPreviewClick(request) {
  const { pathname } = request.nextUrl;

  if (
    !isReadRequest(request) ||
    isEcowareRoute(pathname) ||
    startsWithAny(pathname, NON_PAGE_PREFIXES) ||
    isQuoteResponse(request)
  ) {
    return null;
  }

  const referer = request.headers.get("referer");

  if (!referer) {
    return null;
  }

  try {
    const from = new URL(referer);

    if (from.host !== request.headers.get("host") || !isEcowareRoute(from.pathname)) {
      return null;
    }
  } catch {
    return null;
  }

  return ecowareRouteFor(pathname);
}

/**
 * On shaktifoodsus.com, the Ecoware page a request is really for
 * ("/ecoware/about" -> "/about"), or null. Those pages live on the
 * Simpli Ecoware site, so they are not served twice under two brands.
 */
function ecowarePathRequestedOnShakti(hostname, pathname) {
  if (!SHAKTI_PUBLIC_HOSTS.has(hostname)) {
    return null;
  }

  if (pathname === "/ecoware") {
    return "/";
  }

  if (pathname.startsWith("/ecoware/")) {
    return pathname.slice("/ecoware".length);
  }

  return ECOWARE_ONLY_PATHS.has(pathname) ? pathname : null;
}


/*
 * united5investment.com: the parent company's one-page site, static files in
 * public/united5/. Its page uses relative links (styles.css, assets/...), so
 * "/" and those files are mapped to /united5/... Every other address on that
 * domain (store pages, /admin, /api) goes to its home page, so the stores are
 * never shown under the company domain. favicon.ico, robots.txt and
 * sitemap.xml are mapped in next.config.mjs (the middleware does not see them).
 */
const COMPANY_SITE_FILES = new Set([
  "/styles.css",
  "/main.js",
  "/og.jpg",
  "/apple-touch-icon.png"
]);

function companySiteResponse(request) {
  const { pathname } = request.nextUrl;
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();

  if (host.startsWith("www.")) {
    return NextResponse.redirect(
      `https://${host.slice(4)}${pathname}${request.nextUrl.search}`,
      301
    );
  }

  if (pathname === "/" || pathname === "/index.html") {
    const url = request.nextUrl.clone();
    url.pathname = "/united5/index.html";
    return NextResponse.rewrite(url);
  }

  if (
    COMPANY_SITE_FILES.has(pathname) ||
    (pathname.startsWith("/assets/") && !pathname.includes(".."))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = `/united5${pathname}`;
    return NextResponse.rewrite(url);
  }

  if (pathname.startsWith("/united5/")) {
    return NextResponse.next();
  }

  return NextResponse.redirect(`https://${host}/`, 301);
}

export async function middleware(request) {
  const { pathname, search } = request.nextUrl;

  // united5investment.com: the parent company's own site, nothing else.
  if (isCompanyHostname(request.headers.get("host"))) {
    return companySiteResponse(request);
  }

  // shakti-foods.com and www.shakti-foods.com → the same page on
  // shaktifoodsus.com. Google's Change of Address tool checks for 301s;
  // form posts get a 308 so the browser keeps the method and the body.
  const legacyRedirectUrl = getShaktiLegacyRedirectUrl({
    hostHeader: request.headers.get("host"),
    pathname,
    search
  });

  if (legacyRedirectUrl) {
    const keepsMethod =
      request.method !== "GET" && request.method !== "HEAD";

    return NextResponse.redirect(
      legacyRedirectUrl,
      keepsMethod ? 308 : 301
    );
  }

  // simpliecoware.vercel.app and www.simpliecoware.com → the same page on
  // the main Ecoware address (NEXT_PUBLIC_ECOWARE_URL), once it is set.
  const ecowareAliasRedirectUrl = getEcowareAliasRedirectUrl({
    hostHeader: request.headers.get("host"),
    pathname,
    search
  });

  if (ecowareAliasRedirectUrl) {
    const keepsMethod =
      request.method !== "GET" && request.method !== "HEAD";

    return NextResponse.redirect(
      ecowareAliasRedirectUrl,
      keepsMethod ? 308 : 301
    );
  }

  const requestHostname = (request.headers.get("host") || "")
    .split(":")[0]
    .toLowerCase();

  const ecowarePath = ecowarePathRequestedOnShakti(requestHostname, pathname);

  if (ecowarePath) {
    const ecowareUrl = new URL(
      getStorefrontPageUrl(ECOWARE_STOREFRONT, ecowarePath)
    );

    // Never redirect to ourselves (e.g. if the Ecoware URL is misconfigured).
    if (!SHAKTI_PUBLIC_HOSTS.has(ecowareUrl.hostname)) {
      ecowareUrl.search = search;

      const keepsMethod =
        request.method !== "GET" && request.method !== "HEAD";

      return NextResponse.redirect(ecowareUrl, keepsMethod ? 308 : 301);
    }
  }

  // Keep existing Supabase admin authentication behavior.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return updateSession(request);
  }

  const hostname = (request.headers.get("host") || "")
    .split(":")[0]
    .toLowerCase();

  const isEcowareHost = ECOWARE_HOSTS.has(hostname);

  // The customer quote response page answers on every website.
  if (isQuoteResponse(request)) {
    return NextResponse.next();
  }

  if (!isEcowareHost) {
    // Previews / localhost: keep clicks from Ecoware pages on Ecoware.
    if (!SHAKTI_PUBLIC_HOSTS.has(hostname)) {
      const previewRoute = ecowareRouteForPreviewClick(request);

      if (previewRoute) {
        const url = request.nextUrl.clone();
        url.pathname = previewRoute;

        return NextResponse.redirect(url, 307);
      }
    }

    return NextResponse.next();
  }

  // ---- Simpli Ecoware domain ----

  // Old /ecoware/... addresses (links, emails, Google) -> the clean address.
  // Only for page views: a form posted from a page opened before this
  // change still reaches its route.
  if (isEcowareRoute(pathname)) {
    if (!isReadRequest(request)) {
      return NextResponse.next();
    }

    // Built from the allow-listed Ecoware hostname (always https).
    const url = new URL(
      `${cleanEcowarePath(pathname)}${search}`,
      `https://${hostname}`
    );

    return NextResponse.redirect(url, 301);
  }

  // API, admin, sign-in and files stay exactly where they are.
  if (startsWithAny(pathname, NON_PAGE_PREFIXES)) {
    return NextResponse.next();
  }

  // Every other address is an Ecoware page, including /cart and /checkout.
  const url = request.nextUrl.clone();
  url.pathname = ecowareRouteFor(pathname);

  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};