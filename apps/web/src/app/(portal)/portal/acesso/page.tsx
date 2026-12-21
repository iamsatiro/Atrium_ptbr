"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { verifyPortalMagicLink } from "@/modules/portal";

function VerifyMagicLinkContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("Link de acesso inválido ou incompleto.");
      return;
    }

    verifyPortalMagicLink(token)
      .then((res) => {
        if (res.projectId) {
          router.replace(`/portal/projetos/${res.projectId}`);
        } else {
          router.replace("/portal");
        }
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : "Este link de acesso expirou ou foi revogado.",
        );
      });
  }, [token, router]);

  if (error) {
    return (
      <div className="max-w-md mx-auto mt-12 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-center space-y-4">
        <h1 className="text-lg font-bold">Não foi possível entrar</h1>
        <p className="text-sm text-[var(--muted-foreground)]">{error}</p>
        <Link
          href="/portal"
          className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium rounded-xl bg-[var(--primary)] text-white hover:opacity-90"
        >
          Solicitar novo link de acesso
        </Link>
      </div>
    );
  }

  return (
    <div className="p-12 text-center text-sm text-[var(--muted-foreground)]">
      Validando seu acesso seguro ao Portal do Cliente...
    </div>
  );
}

export default function PortalAccessPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-[var(--muted-foreground)]">
          Carregando...
        </div>
      }
    >
      <VerifyMagicLinkContent />
    </Suspense>
  );
}
