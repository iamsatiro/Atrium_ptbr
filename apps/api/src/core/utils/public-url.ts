type Env = Record<string, string | undefined>;

const PUBLIC_URL_VARS: string[] = ["WEB_URL", "API_URL", "BETTER_AUTH_URL"];

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

export function publicUrlError(env: Env = process.env): string | null {
  for (const key of PUBLIC_URL_VARS) {
    const value: string = (env[key] ?? "").trim();
    if (value && !isHttpUrl(value)) {
      return `${key} is "${value}", which is not a full URL. Include the scheme, e.g. http://192.168.1.10:8080 or https://satyr.example.com.`;
    }
  }
  return null;
}
