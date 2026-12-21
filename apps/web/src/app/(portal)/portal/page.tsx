"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, LogOut, Mail, MessageCircle } from "lucide-react";
import { PROJECT_CLIENT_STATUS_LABELS, type ProjectClientStatus } from "@atrium/shared";
import { Badge, useToast } from "@/core";
import {
  getPortalMe,
  listPortalProjects,
  logoutPortal,
  requestNewPortalLink,
  type PortalProjectSummary,
  type PortalSessionInfo,
} from "@/modules/portal";

const DGP_WHATSAPP =
  process.env.NEXT_PUBLIC_DGP_WHATSAPP_URL ||
  `https://wa.me/5579999999999?text=${encodeURIComponent("Olá! Preciso de ajuda para acessar o Portal do Cliente da DGP.")}`;

export default function PortalHomePage() {
  const toast = useToast();
  const [session, setSession] = useState<PortalSessionInfo | null>(null);
  const [projects, setProjects] = useState<PortalProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);

  const [email, setEmail] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    Promise.all([getPortalMe(), listPortalProjects()])
      .then(([me, list]) => {
        setSession(me);
        setProjects(list);
      })
      .catch(() => {
        setExpired(true);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Informe seu e-mail cadastrado.");
      return;
    }
    setRequesting(true);
    try {
      await requestNewPortalLink(email.trim());
      setRequested(true);
      toast.success("Se o e-mail estiver cadastrado, enviaremos um novo link de acesso.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao solicitar novo link");
    } finally {
      setRequesting(false);
    }
  };

  const handleLogout = async () => {
    await logoutPortal().catch(() => {});
    setSession(null);
    setExpired(true);
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-[var(--muted-foreground)]">
        Carregando Portal do Cliente...
      </div>
    );
  }

  if (expired || !session) {
    return (
      <div className="max-w-md mx-auto mt-10 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-5 text-center">
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold">Sessão expirada ou acesso necessário</h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            Para acessar seus projetos, solicite um novo link mágico para o seu e-mail
            cadastrado ou fale com nossa equipe.
          </p>
        </div>

        <form onSubmit={handleRequestLink} className="space-y-3 text-left">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com.br"
            className="w-full px-3 py-2.5 text-sm border border-[var(--border)] rounded-xl bg-[var(--background)]"
          />
          <button
            type="submit"
            disabled={requesting || requested}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-xl bg-[var(--primary)] text-white hover:opacity-90 disabled:opacity-60"
          >
            <Mail className="w-4 h-4" />
            {requested
              ? "Solicitação enviada!"
              : requesting
                ? "Enviando..."
                : "Solicitar novo link de acesso"}
          </button>
        </form>

        <a
          href={DGP_WHATSAPP}
          target="_blank"
          rel="noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
        >
          <MessageCircle className="w-4 h-4" />
          Falar no WhatsApp da DGP
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Olá, {session.client.nome}</h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            Acompanhe o andamento dos seus projetos e envie documentos.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sair
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center text-sm text-[var(--muted-foreground)]">
          Nenhum projeto vinculado à sua conta no momento.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((proj) => {
            const statusLabel =
              PROJECT_CLIENT_STATUS_LABELS[proj.clientStatus as ProjectClientStatus] ??
              proj.clientStatus;
            return (
              <Link
                key={proj.id}
                href={`/portal/projetos/${proj.id}`}
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3 hover:border-[var(--primary)] transition-colors block"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold">{proj.titulo}</h2>
                  <ArrowRight className="w-4 h-4 text-[var(--muted-foreground)] shrink-0 mt-1" />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="info">{statusLabel}</Badge>
                  {proj.numeroProcessoAtual && (
                    <span className="text-[var(--muted-foreground)]">
                      Protocolo {proj.numeroProcessoAtual}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-[var(--muted-foreground)]">
                    <span>Progresso</span>
                    <span>{proj.progress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--primary)]"
                      style={{ width: `${proj.progress}%` }}
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
