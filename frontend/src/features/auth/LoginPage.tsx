import { Mail, Smartphone } from "lucide-react";
import { Logo } from "@/components/Logo.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { BACKEND_URL } from "@/lib/api/client.ts";
import { useAuthStore } from "@/stores/auth.ts";
import { EmailForm } from "./EmailForm.tsx";
import { PhoneForm } from "./PhoneForm.tsx";

export function LoginPage() {
  const setToken = useAuthStore((s) => s.setToken);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_480px]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-panel p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <Logo className="size-7" />
          <span className="text-[15px] font-semibold tracking-tight">YKtrade</span>
        </div>
        <div className="relative z-10 max-w-md">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-accent">Perpetual futures</p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-fg">
            Trade BTC and ETH perpetuals with up to 20× leverage.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            A price-time priority order book, margin locked per order, and positions valued at the live Binance mark price.
          </p>
          <dl className="mt-8 grid grid-cols-3 gap-px overflow-hidden rounded-md border border-line bg-line">
            {[["Markets", "2"], ["Max leverage", "20×"], ["Mark price", "Live"]].map(([k, v]) => (
              <div key={k} className="bg-panel px-4 py-3">
                <dt className="text-[11px] text-muted">{k}</dt>
                <dd className="num mt-0.5 text-base text-fg">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="text-[11px] text-faint">Learning project · demo funds only · not a real exchange</p>
        <GridBackdrop />
      </aside>

      <main className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-[360px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <Logo className="size-7" />
            <span className="text-[15px] font-semibold">YKtrade</span>
          </div>
          <h2 className="text-lg font-semibold tracking-tight">Welcome back</h2>
          <p className="mt-1 text-xs text-muted">Log in or create an account to start trading.</p>

          <Tabs defaultValue="email" className="mt-6">
            <TabsList className="mb-5 border-b border-line">
              <TabsTrigger value="email"><Mail className="size-3.5" />Email</TabsTrigger>
              <TabsTrigger value="phone"><Smartphone className="size-3.5" />Phone</TabsTrigger>
            </TabsList>
            <TabsContent value="email"><EmailForm onToken={setToken} /></TabsContent>
            <TabsContent value="phone"><PhoneForm onToken={setToken} /></TabsContent>
          </Tabs>

          <div className="my-6 flex items-center gap-3 text-[11px] text-faint">
            <span className="h-px flex-1 bg-line" />or continue with<span className="h-px flex-1 bg-line" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button asChild variant="secondary" size="lg">
              <a href={`${BACKEND_URL}/auth/github`}><GithubMark />GitHub</a>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <a href={`${BACKEND_URL}/auth/google`}><GoogleMark />Google</a>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}

function GridBackdrop() {
  return (
    <svg className="pointer-events-none absolute inset-0 size-full opacity-[0.35]" aria-hidden="true">
      <defs>
        <pattern id="g" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" fill="none" stroke="#1e2228" strokeWidth="1" />
        </pattern>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f1114" stopOpacity="1" />
          <stop offset="0.5" stopColor="#0f1114" stopOpacity="0" />
          <stop offset="1" stopColor="#0f1114" stopOpacity="1" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#g)" />
      <rect width="100%" height="100%" fill="url(#fade)" />
    </svg>
  );
}

function GithubMark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}
