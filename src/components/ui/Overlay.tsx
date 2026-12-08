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
import { IconButton } from "./Button";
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
function SheetTitle({
  title,
  drawer = false,
}: {
  title: string;
  drawer?: boolean;
}) {
  const Title = drawer ? Drawer.Title : Dialog.Title;
  return <Title className="sheet-title">{title}</Title>;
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
    <IconButton
      icon="close"
      label="Закрыть"
      tone="primary"
      className="close-btn"
      onClick={onClose}
    />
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
              <SheetTitle title={title} drawer />
              {close}
            </header>
            <div className="dialog-body scroll-area">{children}</div>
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
            <SheetTitle title={title} />
            {close}
          </header>
          <div className="dialog-body scroll-area">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
