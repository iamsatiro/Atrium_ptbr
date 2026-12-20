"use client";

import { ThemeProvider } from "next-themes";
import { ConfirmProvider } from "../ui/confirm-modal";
import { ToastProvider } from "../ui/toast";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ConfirmProvider>
        <ToastProvider>{children}</ToastProvider>
      </ConfirmProvider>
    </ThemeProvider>
  );
}
