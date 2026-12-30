import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner.tsx";
import { TooltipProvider } from "@/components/ui/tooltip.tsx";
import { ApiError } from "@/lib/api/client.ts";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't hammer the server when it's down; auth errors never retry.
      retry: (count, err) => !(err instanceof ApiError && (err.isAuth || err.status === 404)) && count < 2,
      refetchOnWindowFocus: true,
      staleTime: 1000,
    },
  },
});

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={250}>
        {children}
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
