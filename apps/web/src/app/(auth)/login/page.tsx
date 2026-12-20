"use client";

import { useState } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import { postAuth, setActiveOrgAndRedirect } from "@/core";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await postAuth("/sign-in/email", { email, password });
    if (!result.ok) {
      setError(result.message || "Credenciais inválidas");
      setLoading(false);
      return;
    }

    const destination = await setActiveOrgAndRedirect("/dashboard");
    window.location.href = destination;
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--background)]">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[var(--primary)] text-white flex items-center justify-center mx-auto">
            <Flame size={20} />
          </div>
          <h1 className="text-2xl font-bold">Entrar no Satyr</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Informe suas credenciais para acessar os módulos
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-500/10 border border-red-500/20 rounded-lg">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="voce@empresa.com"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              Senha
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="text-center text-sm text-[var(--muted-foreground)]">
          Não tem uma conta?{" "}
          <Link href="/signup" className="text-[var(--primary)] hover:underline">
            Cadastre-se
          </Link>
        </p>
      </div>
    </div>
  );
}
