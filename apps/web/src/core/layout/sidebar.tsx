"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Flame,
  Users,
  FileText,
  SlidersHorizontal,
  Shield,
} from "lucide-react";
import type { AppModuleKey, ModulePermissionsMap } from "@atrium/shared";
import { Badge } from "../ui/badge";
import { apiFetch } from "../utils/api";
import { cn } from "../utils/cn";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  moduleKey: AppModuleKey;
  badge?: string;
  badgeVariant?: "default" | "muted";
}

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Visão Geral", icon: LayoutDashboard, moduleKey: "dashboard" },
  {
    href: "/dashboard/projetos",
    label: "Projetos",
    icon: Flame,
    moduleKey: "projetos",
    badge: "Ativo",
    badgeVariant: "default",
  },
  {
    href: "/dashboard/crm",
    label: "Clientes (CRM)",
    icon: Users,
    moduleKey: "crm",
  },
  {
    href: "/dashboard/financeiro",
    label: "Financeiro",
    icon: FileText,
    moduleKey: "financeiro",
    badge: "Base",
    badgeVariant: "muted",
  },
  {
    href: "/dashboard/cadastros",
    label: "Cadastros",
    icon: SlidersHorizontal,
    moduleKey: "cadastros",
  },
  {
    href: "/dashboard/usuarios",
    label: "Usuários & Acessos",
    icon: Shield,
    moduleKey: "usuarios",
  },
];

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const [permissions, setPermissions] = useState<ModulePermissionsMap | null>(null);

  useEffect(() => {
    apiFetch<{ permissions: ModulePermissionsMap }>("/usuarios/me-permissions")
      .then((res) => setPermissions(res.permissions))
      .catch(() => {
        // fallback: keep default visible items
      });
  }, []);

  const visibleItems = permissions
    ? navItems.filter((item) => permissions[item.moduleKey] !== "NONE")
    : navItems;

  return (
    <nav className="space-y-1 flex-1">
      {visibleItems.map(({ href, label, icon: Icon, badge, badgeVariant }) => {
        const isActive =
          pathname === href ||
          (href !== "/dashboard" && pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              "flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors",
              isActive
                ? "bg-[var(--muted)] font-medium text-[var(--foreground)]"
                : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]",
            )}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon size={17} className="shrink-0" />
              <span className="truncate">{label}</span>
            </span>
            {badge && (
              <Badge variant={badgeVariant ?? "muted"} className="text-[10px] px-1.5 py-0">
                {badge}
              </Badge>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
