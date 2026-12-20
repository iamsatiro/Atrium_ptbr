import type { Instrumentation } from "next";
import { resolveInternalApiUrl } from "./core/utils/internal-api-url";

export async function register(): Promise<void> {
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      resolveInternalApiUrl(process.env);
    } catch (err) {
      console.error((err as Error).message);
      process.exit(1);
    }
  }
}

export const onRequestError: Instrumentation.onRequestError = async () => {};
