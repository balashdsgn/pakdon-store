export type AssistantContext = {
  source: "chat" | "calculator" | "category" | "product";
  productId?: string;
  variantId?: string;
  config?: unknown;
  category?: string;
};
export const assistantEnabled =
  process.env.NEXT_PUBLIC_ASSISTANT_ENABLED === "true";
/** A future assistant listens to this event. An unhandled request falls back to the existing lead form. */
export function openAssistant(
  context: AssistantContext,
  fallback?: () => void,
) {
  if (assistantEnabled && typeof window !== "undefined") {
    const handled = !window.dispatchEvent(
      new CustomEvent("pakdon:assistant", {
        detail: context,
        cancelable: true,
      }),
    );
    if (handled) return;
  }
  if (context.source !== "chat") fallback?.();
}
