import { lazy, Suspense, useEffect } from "react";
import { LoginPage } from "@/features/auth/LoginPage.tsx";
import { Logo } from "@/components/Logo.tsx";
import { takeTokenFromAddress, useAuthStore } from "@/stores/auth.ts";

// The terminal (charts, tables) loads only after login.
const TerminalPage = lazy(() => import("@/features/terminal/TerminalPage.tsx").then((m) => ({ default: m.TerminalPage })));

export function App() {
  const token = useAuthStore((s) => s.token);
  const setToken = useAuthStore((s) => s.setToken);

  // GitHub / Google login lands on /#token=...
  useEffect(() => {
    const fromAddress = takeTokenFromAddress();
    if (fromAddress) setToken(fromAddress);
  }, [setToken]);

  if (!token) return <LoginPage />;
  return (
    <Suspense fallback={<Splash />}>
      <TerminalPage />
    </Suspense>
  );
}

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center">
      <Logo className="size-8 animate-pulse" />
    </div>
  );
}
