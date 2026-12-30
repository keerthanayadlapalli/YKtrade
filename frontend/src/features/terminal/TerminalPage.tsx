import { useRef } from "react";
import { BarChart3, BookOpen, History, SquarePen } from "lucide-react";
import { Panel, PanelHeader } from "@/components/Panel.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { AccountSummary } from "@/features/account/AccountSummary.tsx";
import { PriceChart } from "@/features/chart/PriceChart.tsx";
import { MarketHeader } from "@/features/market/MarketHeader.tsx";
import { OrderEntry } from "@/features/order-entry/OrderEntry.tsx";
import { OrderBook } from "@/features/orderbook/OrderBook.tsx";
import { Portfolio } from "@/features/portfolio/Portfolio.tsx";
import { RecentTrades } from "@/features/trades/RecentTrades.tsx";
import { useMediaQuery } from "@/hooks/useMediaQuery.ts";
import { useTerminalStore, type MobilePane } from "@/stores/terminal.ts";
import { TopNav } from "./TopNav.tsx";

/**
 * Layout
 * - Desktop (≥1280px): chart | book + trades | order entry + account, portfolio underneath.
 * - Tablet (768–1279px): chart full width, then book/trades beside order entry, then portfolio.
 * - Mobile (<768px): one pane at a time (chart, book, trades, trade) + portfolio.
 */
export function TerminalPage() {
  const portfolioRef = useRef<HTMLDivElement>(null);
  const desktop = useMediaQuery("(min-width: 1280px)");
  const tablet = useMediaQuery("(min-width: 768px)");
  const scrollToPortfolio = () => portfolioRef.current?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <TopNav onPortfolio={scrollToPortfolio} />
      <MarketHeader />
      {desktop ? <DesktopLayout portfolioRef={portfolioRef} /> : tablet ? <TabletLayout portfolioRef={portfolioRef} /> : <MobileLayout portfolioRef={portfolioRef} />}
    </div>
  );
}

type LayoutProps = { portfolioRef: React.RefObject<HTMLDivElement | null> };

function DesktopLayout({ portfolioRef }: LayoutProps) {
  return (
    <div className="grid flex-1 grid-cols-[minmax(0,1fr)_300px_320px] grid-rows-[minmax(540px,calc(100vh-14rem))_minmax(260px,auto)] gap-px bg-line">
      <Panel><PriceChart /></Panel>
      <Panel className="grid grid-rows-[3fr_2fr] gap-px bg-line">
        <Panel>
          <PanelHeader title="Order book" />
          <OrderBook rows={11} />
        </Panel>
        <Panel>
          <PanelHeader title="Recent trades" />
          <RecentTrades />
        </Panel>
      </Panel>
      <Panel className="row-span-2 overflow-y-auto">
        <PanelHeader title="Place order" />
        <OrderEntry />
        <div className="border-t border-line">
          <PanelHeader title="Account" className="border-b-0" />
          <AccountSummary />
        </div>
      </Panel>
      <Panel ref={portfolioRef} className="col-span-2 min-h-[260px]"><Portfolio /></Panel>
    </div>
  );
}

function TabletLayout({ portfolioRef }: LayoutProps) {
  return (
    <div className="flex flex-1 flex-col gap-px bg-line">
      <Panel className="h-[420px]"><PriceChart /></Panel>
      <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-px bg-line">
        <Panel>
          <Tabs defaultValue="book" className="flex h-[520px] flex-col">
            <TabsList className="border-b border-line px-3">
              <TabsTrigger value="book">Order book</TabsTrigger>
              <TabsTrigger value="trades">Recent trades</TabsTrigger>
            </TabsList>
            <TabsContent value="book" className="flex min-h-0 flex-1 flex-col outline-none"><OrderBook rows={12} /></TabsContent>
            <TabsContent value="trades" className="flex min-h-0 flex-1 flex-col outline-none"><RecentTrades /></TabsContent>
          </Tabs>
        </Panel>
        <Panel>
          <PanelHeader title="Place order" />
          <OrderEntry />
        </Panel>
      </div>
      <Panel><PanelHeader title="Account" /><AccountSummary /></Panel>
      <Panel ref={portfolioRef} className="min-h-[280px]"><Portfolio /></Panel>
    </div>
  );
}

const PANES: { id: MobilePane; label: string; icon: typeof BarChart3 }[] = [
  { id: "chart", label: "Chart", icon: BarChart3 },
  { id: "book", label: "Book", icon: BookOpen },
  { id: "trades", label: "Trades", icon: History },
  { id: "trade", label: "Trade", icon: SquarePen },
];

function MobileLayout({ portfolioRef }: LayoutProps) {
  const pane = useTerminalStore((s) => s.mobilePane);
  const setPane = useTerminalStore((s) => s.setMobilePane);
  const setSide = useTerminalStore((s) => s.setSide);

  return (
    <div className="flex flex-1 flex-col gap-px bg-line pb-16">
      <div className="grid grid-cols-4 bg-panel">
        {PANES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setPane(id)}
            className={`flex h-10 cursor-pointer items-center justify-center gap-1.5 border-b-2 text-xs ${pane === id ? "border-accent text-fg" : "border-transparent text-muted"}`}
          >
            <Icon className="size-3.5" />{label}
          </button>
        ))}
      </div>
      <Panel className={pane === "chart" ? "h-[380px]" : "hidden"}><PriceChart /></Panel>
      {pane === "book" && <Panel className="h-[460px]"><OrderBook rows={10} /></Panel>}
      {pane === "trades" && <Panel className="h-[420px]"><RecentTrades /></Panel>}
      {pane === "trade" && (
        <>
          <Panel><OrderEntry /></Panel>
          <Panel><AccountSummary /></Panel>
        </>
      )}
      <Panel ref={portfolioRef} className="min-h-[260px]"><Portfolio /></Panel>

      {pane !== "trade" && (
        <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t border-line bg-panel p-2">
          <button onClick={() => { setSide("buy"); setPane("trade"); }} className="h-10 cursor-pointer rounded-md bg-up text-sm font-semibold text-[#04140d]">Buy / Long</button>
          <button onClick={() => { setSide("sell"); setPane("trade"); }} className="h-10 cursor-pointer rounded-md bg-down text-sm font-semibold text-white">Sell / Short</button>
        </div>
      )}
    </div>
  );
}
