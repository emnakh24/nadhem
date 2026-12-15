import { Toaster as Sonner } from "sonner";
import { useUiStore } from "@/store/ui";

/** Notifications aux couleurs de la marque (message du serveur toujours affiché). */
export function Toaster() {
  const theme = useUiStore((s) => s.resolvedTheme);
  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      closeButton
      gap={10}
      toastOptions={{
        duration: 5000,
        classNames: {
          toast: "group !rounded-lg !border !border-border !bg-popover !text-popover-foreground !shadow-lg !font-sans",
          title: "!font-medium",
          description: "!text-muted-foreground",
          success: "[&_[data-icon]]:!text-sante-vert",
          error: "!border-sante-rouge/30 [&_[data-icon]]:!text-sante-rouge",
          warning: "[&_[data-icon]]:!text-sante-orange",
          actionButton: "!bg-primary !text-primary-foreground",
          closeButton: "!bg-popover !border-border !text-muted-foreground",
        },
      }}
    />
  );
}
