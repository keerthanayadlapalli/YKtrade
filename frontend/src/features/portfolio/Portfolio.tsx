import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Unavailable } from "@/components/Unavailable.tsx";
import { useOrders, usePositions } from "@/hooks/queries.ts";
import { PositionsTable } from "./PositionsTable.tsx";
import { OpenOrdersTable, OrderHistoryTable } from "./OrdersTables.tsx";

export function Portfolio() {
  const { data: positions } = usePositions();
  const orders = useOrders();
  const openCount = orders.data?.filter((o) => o.status === "open").length ?? 0;

  return (
    <Tabs defaultValue="positions" className="flex min-h-0 flex-1 flex-col">
      <TabsList className="shrink-0 border-b border-line px-3">
        <TabsTrigger value="positions">Positions<Count n={positions?.length} /></TabsTrigger>
        <TabsTrigger value="open">Open orders<Count n={openCount} /></TabsTrigger>
        <TabsTrigger value="history">Order history</TabsTrigger>
        <span className="flex h-9 items-center gap-1.5 text-xs text-faint">
          Trade history <Unavailable reason="The backend has no per-user trade history route yet. Your fills are reflected in order history and positions." />
        </span>
      </TabsList>
      <TabsContent value="positions" className="flex min-h-0 flex-1 flex-col outline-none"><PositionsTable /></TabsContent>
      <TabsContent value="open" className="flex min-h-0 flex-1 flex-col outline-none">
        <OpenOrdersTable orders={orders.data} isLoading={orders.isLoading} error={orders.error} />
      </TabsContent>
      <TabsContent value="history" className="flex min-h-0 flex-1 flex-col outline-none">
        <OrderHistoryTable orders={orders.data} isLoading={orders.isLoading} error={orders.error} />
      </TabsContent>
    </Tabs>
  );
}

function Count({ n }: { n?: number }) {
  if (!n) return null;
  return <span className="num rounded-sm bg-raised px-1 text-[10px] text-fg-dim">{n}</span>;
}

