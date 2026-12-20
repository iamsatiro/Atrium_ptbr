export function publicApiUrl(config: { get: (key: string) => string | undefined }): string {
  return (
    config.get("API_URL") ||
    config.get("BETTER_AUTH_URL") ||
    "http://localhost:3001"
  ).replace(/\/+$/, "");
}
