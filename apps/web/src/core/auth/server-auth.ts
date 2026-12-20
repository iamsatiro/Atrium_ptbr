import "server-only";
import { unstable_rethrow } from "next/navigation";
import { serverFetch } from "../utils/server-api";

export interface ServerSession {
  user?: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
  session?: {
    id: string;
    activeOrganizationId?: string | null;
  };
}

export interface ServerActiveOrg {
  id: string;
  name: string;
  slug: string | null;
  role: string;
}

export async function getServerSession(): Promise<ServerSession | null> {
  try {
    const res = await serverFetch("/api/auth/get-session");
    if (!res.ok) return null;
    return (await res.json()) as ServerSession;
  } catch (err) {
    unstable_rethrow(err);
    console.error("Failed to load session", err);
    return null;
  }
}

export async function getServerActiveOrg(): Promise<ServerActiveOrg | null> {
  try {
    const res = await serverFetch("/api/organization/current");
    if (!res.ok) return null;
    const org = (await res.json()) as Partial<ServerActiveOrg>;
    if (!org?.id) return null;
    return {
      id: org.id,
      name: org.name ?? "",
      slug: org.slug ?? null,
      role: org.role ?? "owner",
    };
  } catch (err) {
    unstable_rethrow(err);
    console.error("Failed to load active organization", err);
    return null;
  }
}
