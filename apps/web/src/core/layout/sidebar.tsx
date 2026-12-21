"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Flame,
  Users,
  FileText,
  SlidersHorizontal,
} from "lucide-react";
import { Badge } from "../ui/badge";
import { cn } from "../utils/cn";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
  badgeVariant?: "default" | "muted";
}

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Visão Geral", icon: LayoutDashboard },
  {
    href: "/dashboard/projetos",
    label: "Projetos",
    icon: Flame,
    badge: "Ativo",
    badgeVariant: "default",
  },
  {
    href: "/dashboard/crm",
    label: "Clientes (CRM)",
    icon: Users,
  },
  {
    href: "/dashboard/financeiro",
    label: "Financeiro",
    icon: FileText,
    badge: "Base",
    badgeVariant: "muted",
  },
  {
    href: "/dashboard/cadastros",
    label: "Cadastros",
    icon: SlidersHorizontal,
  },
];

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="space-y-1 flex-1">
      {navItems.map(({ href, label, icon: Icon, badge, badgeVariant }) => {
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
