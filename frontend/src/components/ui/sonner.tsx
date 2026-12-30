import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast: "!bg-panel !border !border-line-strong !text-fg !rounded-md !text-xs !shadow-xl !shadow-black/60",
          description: "!text-muted",
          success: "[&_[data-icon]]:!text-up",
          error: "[&_[data-icon]]:!text-down",
        },
      }}
    />
  );
}
