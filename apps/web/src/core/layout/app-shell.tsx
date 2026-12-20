"use client";

import { useState } from "react";
import { Menu, X, Flame } from "lucide-react";
import { useSession } from "../auth/session-context";
import { initials } from "../utils/initials";
import { SidebarNav } from "./sidebar";
import { SignOutButton } from "./sign-out-button";
import { ThemeToggle } from "./theme-toggle";

const ROLE_LABELS: Record<string, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  member: "Membro",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { userName, role, orgName } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <>
      <div className="flex items-center gap-2.5 px-2 pb-5 mb-4 border-b border-[var(--border)]">
        <div className="w-8 h-8 rounded-lg bg-[var(--primary)] text-white flex items-center justify-center shrink-0">
          <Flame size={17} />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold leading-tight truncate">Satyr</p>
          <p className="text-[11px] text-[var(--muted-foreground)] truncate">
            {orgName || "Workspace"}
          </p>
        </div>
      </div>

      <SidebarNav onNavigate={() => setMobileOpen(false)} />

      <div className="mt-auto pt-4 border-t border-[var(--border)] space-y-2">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="w-8 h-8 rounded-full bg-[var(--muted)] border border-[var(--border)] flex items-center justify-center text-xs font-semibold shrink-0">
            {initials(userName, "U")}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold truncate">{userName || "Usuário"}</p>
            <p className="text-[11px] text-[var(--muted-foreground)] truncate">
              {ROLE_LABELS[role] ?? role}
            </p>
          </div>
        </div>
        <SignOutButton />
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[var(--background)] text-[var(--foreground)]">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 border-r border-[var(--border)] p-4 flex-col sticky top-0 h-screen overflow-y-auto shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile header */}
      <header className="md:hidden fixed top-0 inset-x-0 h-14 z-40 border-b border-[var(--border)] bg-[var(--background)] px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="p-2 -ml-2 rounded-lg hover:bg-[var(--muted)]"
          aria-label="Abrir menu"
        >
          <Menu size={20} />
        </button>
        <span className="text-sm font-bold truncate">Satyr</span>
        <ThemeToggle />
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[var(--background)] border-r border-[var(--border)] p-4 flex flex-col h-full overflow-y-auto">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-[var(--muted)]"
              aria-label="Fechar menu"
            >
              <X size={18} />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="hidden md:flex items-center justify-between px-6 lg:px-8 h-14 border-b border-[var(--border)] shrink-0">
          <p className="text-xs text-[var(--muted-foreground)]">
            Arquitetura modular · Gestão PSCIP / CBMSE
          </p>
          <ThemeToggle />
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-md:pt-[4.5rem]">
          {children}
        </main>
      </div>
    </div>
  );
}
