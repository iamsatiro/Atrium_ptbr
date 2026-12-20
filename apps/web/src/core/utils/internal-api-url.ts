export function resolveInternalApiUrl(env: Record<string, string | undefined>): string {
  if (env.INTERNAL_API_URL) return env.INTERNAL_API_URL.replace(/\/+$/, "");
  if (env.NODE_ENV === "production") {
    throw new Error(
      "INTERNAL_API_URL is not set. Set it to the address the web app reaches the API at, e.g. http://atrium-api:3001.",
    );
  }
  return "http://localhost:3001";
}

export function forwardHeaders(
  cookie: string,
  forwardedFor: string | null,
): Record<string, string> {
  const headers: Record<string, string> = { Cookie: cookie };
  if (forwardedFor) headers["X-Forwarded-For"] = forwardedFor;
  return headers;
}
