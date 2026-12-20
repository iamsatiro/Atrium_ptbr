import type { Page } from "@playwright/test";

export const API_URL = "http://localhost:3001";

export async function getCsrfToken(page: Page): Promise<string> {
  await page.request.get(`${API_URL}/api/health/config`);
  const cookies = await page.context().cookies();
  return cookies.find((c) => c.name === "csrf-token")?.value ?? "";
}

export async function apiPost<T = unknown>(
  page: Page,
  path: string,
  data: unknown,
): Promise<T> {
  const csrfToken = await getCsrfToken(page);
  const res = await page.request.post(`${API_URL}/api${path}`, {
    data,
    headers: { "x-csrf-token": csrfToken },
  });
  if (!res.ok()) {
    throw new Error(`POST ${path} failed (${res.status()}): ${await res.text()}`);
  }
  return (await res.json()) as T;
}
