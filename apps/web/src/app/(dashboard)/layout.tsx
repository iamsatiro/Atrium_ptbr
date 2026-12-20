import { redirect } from "next/navigation";
import { getServerActiveOrg, getServerSession } from "@/core/auth/server-auth";
import { SessionProvider } from "@/core/auth/session-context";
import { AppShell } from "@/core/layout/app-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, activeOrg] = await Promise.all([
    getServerSession(),
    getServerActiveOrg(),
  ]);

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <SessionProvider
      userId={session.user.id}
      userName={session.user.name}
      userEmail={session.user.email}
      role={activeOrg?.role ?? "owner"}
      orgId={activeOrg?.id ?? ""}
      orgName={activeOrg?.name ?? ""}
    >
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
