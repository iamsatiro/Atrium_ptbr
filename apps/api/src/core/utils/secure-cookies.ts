type Env = Record<string, string | undefined>;

function configuredUrl(env: Env): string {
  return (env.API_URL || env.BETTER_AUTH_URL || env.WEB_URL || "").trim().toLowerCase();
}

export function secureCookies(env: Env = process.env): boolean {
  const explicit: string = (env.SECURE_COOKIES ?? "").trim();
  if (explicit) return explicit === "true";
  if (configuredUrl(env).startsWith("http://")) return false;
  return env.NODE_ENV === "production";
}

export function insecureCookiesInProduction(env: Env = process.env): boolean {
  return env.NODE_ENV === "production" && !secureCookies(env);
}

export function cookieUrlWarning(env: Env = process.env): string | null {
  if (insecureCookiesInProduction(env)) {
    return "Sign-in cookies are not Secure because Satyr is served over plain HTTP.";
  }
  return null;
}
