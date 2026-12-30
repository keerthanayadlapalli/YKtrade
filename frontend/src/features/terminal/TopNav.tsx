import { LogOut, Plus, User, Wallet } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Logo } from "@/components/Logo.tsx";
import { Button } from "@/components/ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu.tsx";
import { DepositDialog } from "@/features/account/DepositDialog.tsx";
import { useBalance } from "@/hooks/queries.ts";
import { api } from "@/lib/api/endpoints.ts";
import { fmtUsd } from "@/lib/format.ts";
import { useAuthStore } from "@/stores/auth.ts";

export function TopNav({ onPortfolio }: { onPortfolio: () => void }) {
  const { data: balance } = useBalance();
  const clear = useAuthStore((s) => s.clear);
  const qc = useQueryClient();

  async function logout() {
    try {
      await api.logout();
    } catch {
      // Token may already be invalid; we log out locally either way.
    } finally {
      clear();
      qc.clear();
    }
  }

  return (
    <nav className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-line bg-panel px-3">
      <div className="flex items-center gap-5">
        <a href="/" className="flex items-center gap-2">
          <Logo className="size-5" />
          <span className="text-[13px] font-semibold tracking-tight">YKtrade</span>
        </a>
        <div className="flex items-center gap-1 text-xs max-sm:hidden">
          <span className="rounded-sm bg-raised px-2 py-1 font-medium text-fg">Perpetuals</span>
          <button onClick={onPortfolio} className="cursor-pointer rounded-sm px-2 py-1 text-muted hover:text-fg">Portfolio</button>
        </div>
        <span className="rounded-sm border border-warn/30 px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-warn max-md:hidden">Demo</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 rounded-md border border-line px-2.5 py-1 max-sm:hidden">
          <Wallet className="size-3.5 text-muted" />
          <span className="text-[11px] text-muted">Available</span>
          <span className="num text-xs text-fg">{balance ? fmtUsd(balance.balance) : "—"}</span>
          <span className="text-[11px] text-muted">USDT</span>
        </div>
        <DepositDialog>
          <Button variant="primary" size="sm"><Plus />Deposit</Button>
        </DepositDialog>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Account menu"><User /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Logged in</DropdownMenuLabel>
            <DropdownMenuItem onSelect={onPortfolio}><Wallet />Portfolio</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={logout} className="text-down data-[highlighted]:text-down"><LogOut />Log out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}
