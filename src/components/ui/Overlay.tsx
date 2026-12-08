"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Dialog } from "radix-ui";
import { Drawer } from "vaul";
import { Icon } from "./Icon";
export function useSmallScreen() {
  const [small, set] = useState(false);
  useEffect(() => {
    const q = matchMedia("(max-width:767px)");
    const sync = () => set(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);
  return small;
}
export function Overlay({
  open,
  onClose,
  title,
  children,
  placement = "dialog",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  placement?: "dialog" | "menu" | "full";
}) {
  const mobile = useSmallScreen();
  const trigger = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (
      open &&
      document.activeElement instanceof HTMLElement &&
      !document.activeElement.closest("[role=dialog]")
    )
      trigger.current = document.activeElement;
  }, [open]);
  const restore = (e: Event) => {
    if (trigger.current?.isConnected) {
      e.preventDefault();
      trigger.current.focus({ preventScroll: true });
    }
  };
  const close = (
    <button
      type="button"
      aria-label="Закрыть"
      className="icon-btn close-btn"
      onClick={onClose}
    >
      <Icon name="close" />
    </button>
  );
  if (mobile && placement !== "menu")
    return (
      <Drawer.Root
        open={open}
        onOpenChange={(v) => {
          if (!v) onClose();
        }}
        repositionInputs={false}
      >
        <Drawer.Portal>
          <Drawer.Overlay className="overlay" />
          <Drawer.Content
            onCloseAutoFocus={restore}
            className={"sheet " + (placement === "full" ? "sheet-full" : "")}
            aria-describedby={undefined}
          >
            <div className="handle" />
            <header>
              <Drawer.Title>{title}</Drawer.Title>
              {close}
            </header>
            <div className="dialog-body">{children}</div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          onCloseAutoFocus={restore}
          className={"dialog " + (placement === "menu" ? "menu-dialog" : "")}
          aria-describedby={undefined}
        >
          <header>
            <Dialog.Title>{title}</Dialog.Title>
            {close}
          </header>
          <div className="dialog-body">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
