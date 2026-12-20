import Link from "next/link";
import { Flame } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-8 bg-[var(--background)] text-[var(--foreground)]">
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[var(--primary)] text-white flex items-center justify-center">
            <Flame size={26} />
          </div>
          <h1 className="text-5xl font-bold tracking-tight">Satyr</h1>
        </div>
        <p className="text-lg text-[var(--muted-foreground)] max-w-md">
          Plataforma modular para gestão técnica de projetos PSCIP / CBMSE,
          clientes e contratos.
        </p>
      </div>
      <div className="flex gap-4">
        <Link
          href="/login"
          className="px-6 py-3 bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
        >
          Entrar
        </Link>
        <Link
          href="/signup"
          className="px-6 py-3 border border-[var(--border)] rounded-lg font-medium hover:bg-[var(--muted)] transition-colors"
        >
          Criar conta
        </Link>
      </div>
    </div>
  );
}
