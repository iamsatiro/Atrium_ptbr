"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

export interface SessionValue {
  userId: string;
  userName: string;
  userEmail: string;
  role: string;
  orgId: string;
  orgName: string;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({
  children,
  ...session
}: SessionValue & { children: ReactNode }) {
  const value = useMemo<SessionValue>(
    () => ({
      userId: session.userId,
      userName: session.userName,
      userEmail: session.userEmail,
      role: session.role,
      orgId: session.orgId,
      orgName: session.orgName,
    }),
    [
      session.userId,
      session.userName,
      session.userEmail,
      session.role,
      session.orgId,
      session.orgName,
    ],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error("useSession must be used inside a SessionProvider");
  }
  return value;
}
