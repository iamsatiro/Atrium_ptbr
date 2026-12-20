import "server-only";
import { cookies, headers } from "next/headers";
import { forwardHeaders, resolveInternalApiUrl } from "./internal-api-url";

export function internalApiUrl(): string {
  return resolveInternalApiUrl(process.env);
}

export async function serverFetch(path: string): Promise<Response> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  return fetch(`${internalApiUrl()}${path}`, {
    headers: forwardHeaders(cookieStore.toString(), headerStore.get("x-forwarded-for")),
    cache: "no-store",
  });
}
