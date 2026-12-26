/*
 * Hostnames that serve the Simpli Ecoware website. Every other hostname
 * (shaktifoodsus.com, previews, localhost) is Shakti Foods.
 *
 * Keep this list in sync with ECOWARE_HOSTS in middleware.js.
 */
export const ECOWARE_HOSTNAMES = [
  "simpliecoware.vercel.app",
  "www.simpliecoware.com",
  "simpliecoware.com"
];

const ECOWARE_HOSTNAME_SET = new Set(ECOWARE_HOSTNAMES);

/*
 * United 5 Investment, the parent company: a static one-page site in
 * public/united5/ (see companySiteResponse in middleware.js).
 */
export const COMPANY_HOSTNAMES = [
  "united5investment.com",
  "www.united5investment.com"
];

const COMPANY_HOSTNAME_SET = new Set(COMPANY_HOSTNAMES);

export function isCompanyHostname(hostHeader) {
  return COMPANY_HOSTNAME_SET.has(normalizeHostname(hostHeader));
}

/*
 * Shakti Foods' one public address. The older shakti-foods.com addresses
 * forward here (see middleware.js), so search engines list a single site.
 */
export const SHAKTI_PRIMARY_HOSTNAME = "shaktifoodsus.com";
export const SHAKTI_PRIMARY_URL = `https://${SHAKTI_PRIMARY_HOSTNAME}`;

export const SHAKTI_LEGACY_HOSTNAMES = [
  "shakti-foods.com",
  "www.shakti-foods.com"
];

const SHAKTI_LEGACY_HOSTNAME_SET = new Set(SHAKTI_LEGACY_HOSTNAMES);

// Still answered on the old addresses: webhooks and other server-to-server
// callbacks may be registered there, and they do not follow redirects.
const LEGACY_HOST_PASSTHROUGH_PREFIXES = ["/api"];

/*
 * Simpli Ecoware's main address: the hostname of NEXT_PUBLIC_ECOWARE_URL
 * (e.g. "simpliecoware.com"), when it is one of the Ecoware hostnames.
 * Null when it is not set, so nothing below redirects until it is.
 */
export function getEcowarePrimaryHostname() {
  try {
    const hostname = new URL(
      process.env.NEXT_PUBLIC_ECOWARE_URL || ""
    ).hostname.toLowerCase();

    return ECOWARE_HOSTNAME_SET.has(hostname) ? hostname : null;
  } catch {
    return null;
  }
}

/**
 * For a request to another Ecoware address (simpliecoware.vercel.app,
 * www.simpliecoware.com), the same page on the main address, so search
 * engines list one site and old links keep working. Null when the request
 * should be served as it is: already on the main address, not an Ecoware
 * address, no main address set, or an /api callback (see above).
 */
export function getEcowareAliasRedirectUrl({
  hostHeader,
  pathname = "/",
  search = ""
}) {
  const hostname = normalizeHostname(hostHeader);
  const primaryHostname = getEcowarePrimaryHostname();

  if (
    !primaryHostname ||
    hostname === primaryHostname ||
    !ECOWARE_HOSTNAME_SET.has(hostname)
  ) {
    return null;
  }

  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;

  const isPassthrough = LEGACY_HOST_PASSTHROUGH_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );

  if (isPassthrough) {
    return null;
  }

  return `https://${primaryHostname}${path}${search || ""}`;
}

function normalizeHostname(hostHeader) {
  return String(hostHeader || "")
    .split(",")[0]
    .trim()
    .split(":")[0]
    .toLowerCase();
}

/**
 * Returns the normalized Ecoware hostname for a Host header value, or null
 * when the request is not for the Ecoware website. Because only allow-listed
 * names are returned, the result is safe to build absolute URLs from.
 */
export function getEcowareHostname(hostHeader) {
  const hostname = normalizeHostname(hostHeader);

  return ECOWARE_HOSTNAME_SET.has(hostname) ? hostname : null;
}

/**
 * For a request to an old shakti-foods.com address, the same page on
 * shaktifoodsus.com. Null when the request should be served as it is.
 */
export function getShaktiLegacyRedirectUrl({
  hostHeader,
  pathname = "/",
  search = ""
}) {
  if (!SHAKTI_LEGACY_HOSTNAME_SET.has(normalizeHostname(hostHeader))) {
    return null;
  }

  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;

  const isPassthrough = LEGACY_HOST_PASSTHROUGH_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );

  if (isPassthrough) {
    return null;
  }

  return `${SHAKTI_PRIMARY_URL}${path}${search || ""}`;
}
