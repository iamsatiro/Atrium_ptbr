const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

function getCsrfToken(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith("csrf-token="));
  return match ? match.split("=")[1] : undefined;
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

function extractMessage(body: unknown, fallback: string): string {
  if (typeof body === "object" && body !== null && "message" in body) {
    const msg = (body as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim()) return msg;
    if (Array.isArray(msg) && msg.length > 0) return msg.join("; ");
  }
  return fallback;
}

async function doFetch(path: string, options: RequestInit): Promise<Response> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const method = (options.method || "GET").toUpperCase();
  if (MUTATING_METHODS.has(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers["x-csrf-token"] = csrfToken;
    }
  }

  return fetch(`${API_URL}/api${path}`, {
    ...options,
    credentials: "include",
    headers,
  });
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let res = await doFetch(path, options);
  const method = (options.method || "GET").toUpperCase();

  if (res.status === 403) {
    const body = await res.json().catch(() => ({}));
    const message = extractMessage(body, `Erro na API: ${res.status}`);
    if (MUTATING_METHODS.has(method) && message.toLowerCase().includes("csrf")) {
      res = await doFetch(path, options);
    } else {
      throw new ApiError(message, res.status);
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(extractMessage(body, `Erro na API: ${res.status}`), res.status);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function apiUpload<T = unknown>(
  path: string,
  formData: FormData,
): Promise<T> {
  return apiFetch<T>(path, {
    method: "POST",
    body: formData,
  });
}

export async function setActiveOrgAndRedirect(defaultPath = "/dashboard"): Promise<string> {
  const [orgsRes, sessionOrgId] = await Promise.all([
    fetch(`${API_URL}/api/auth/organization/list`, { credentials: "include" }),
    fetch(`${API_URL}/api/auth/get-session`, { credentials: "include" })
      .then(async (res): Promise<string | undefined> => {
        if (!res.ok) return undefined;
        const session = await res.json();
        return session?.session?.activeOrganizationId ?? undefined;
      })
      .catch(() => undefined),
  ]);

  if (!orgsRes.ok) return defaultPath;

  const orgs: { id: string }[] = await orgsRes.json();
  if (!orgs?.length) return defaultPath;

  const isMember = (id?: string): id is string =>
    !!id && orgs.some((o) => o.id === id);

  const targetOrgId = isMember(sessionOrgId) ? sessionOrgId : orgs[0].id;

  if (targetOrgId !== sessionOrgId) {
    await fetch(`${API_URL}/api/auth/organization/set-active`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationId: targetOrgId }),
      credentials: "include",
    });
  }

  return defaultPath;
}
