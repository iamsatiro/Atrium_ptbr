import { Injectable } from "@nestjs/common";
import type {
  AuthSession,
  AuthUser,
  FullOrganization,
  OrgMember,
} from "../types/authenticated-request";

export interface CachedSession {
  user: AuthUser;
  session: AuthSession;
  organization?: FullOrganization;
  member?: OrgMember;
  expiresAt: number;
}

const SOFT_CAP = 1000;

@Injectable()
export class SessionCache {
  private entries = new Map<string, CachedSession>();

  get(token: string): CachedSession | undefined {
    const entry = this.entries.get(token);
    if (entry && entry.expiresAt <= Date.now()) {
      this.entries.delete(token);
      return undefined;
    }
    return entry;
  }

  set(token: string, entry: CachedSession): void {
    this.entries.set(token, entry);
    if (this.entries.size > SOFT_CAP) this.evictExpired();
  }

  delete(token: string): void {
    this.entries.delete(token);
  }

  deleteUser(userId: string): void {
    for (const [token, entry] of this.entries) {
      if (entry.user.id === userId) this.entries.delete(token);
    }
  }

  private evictExpired(): void {
    const now = Date.now();
    for (const [token, entry] of this.entries) {
      if (entry.expiresAt < now) this.entries.delete(token);
    }
  }
}
