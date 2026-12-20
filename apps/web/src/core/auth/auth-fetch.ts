const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

export interface AuthResult {
  ok: boolean;
  message?: string;
  status: number;
  code?: string;
}

const UNREACHABLE =
  "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";

export async function postAuth(path: string, body: unknown): Promise<AuthResult> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "include",
    });
  } catch (err) {
    console.error(err);
    return { ok: false, status: 0, message: UNREACHABLE };
  }

  if (res.ok) {
    return { ok: true, status: res.status };
  }

  const data = (await res.json().catch(() => ({}))) as {
    message?: string;
    code?: string;
  };
  return {
    ok: false,
    status: res.status,
    message: data.message,
    code: data.code,
  };
}
