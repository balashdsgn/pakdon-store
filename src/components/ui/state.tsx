"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import type { ToastItem, ToastOptions } from "./Toast";
const ToastList = dynamic(() => import("./ToastList"));
type Active = { kind: string; detail?: string };
type Actions = {
  productCategory: string | null;
  setProductCategory: (category: string | null) => void;
  open: (kind: string, detail?: string) => void;
  close: () => void;
  toast: (message: string, options?: ToastOptions | (() => void)) => void;
  active: Active | null;
};
const Dialogs = createContext<Actions>({
  productCategory: null,
  setProductCategory: () => {},
  open: () => {},
  close: () => {},
  toast: () => {},
  active: null,
});
export const useDialog = () => useContext(Dialogs);
export const useUI = useDialog;
export function UiProvider({ children }: { children: ReactNode }) {
  const [productCategory, setProductCategory] = useState<string | null>(null);
  const [active, setActive] = useState<Active | null>(null);
  const [notices, setNotices] = useState<ToastItem[]>([]);
  const serial = useRef(0);
  const [hasNotices, setHasNotices] = useState(false);
  const dismiss = useCallback(
    (id: number) => setNotices((current) => current.filter((n) => n.id !== id)),
    [],
  );
  const toast = useCallback(
    (message: string, options: ToastOptions | (() => void) = {}) => {
      setHasNotices(true);
      const normalized =
        typeof options === "function"
          ? { action: { label: "Отменить", onClick: options } }
          : options;
      const item = { ...normalized, id: ++serial.current, message };
      setNotices((current) =>
        [...current.filter((n) => n.message !== message), item].slice(-2),
      );
    },
    [],
  );
  useEffect(() => {
    const offline = () =>
      toast("Нет соединения с интернетом", { tone: "danger" });
    window.addEventListener("offline", offline);
    return () => window.removeEventListener("offline", offline);
  }, [toast]);
  return (
    <Dialogs.Provider
      value={{
        active,
        productCategory,
        setProductCategory,
        open: (kind, detail) => setActive({ kind, detail }),
        close: () => setActive(null),
        toast,
      }}
    >
      {children}
      <div
        className="toast-region"
        aria-live="polite"
        aria-relevant="additions"
      >
        {hasNotices && <ToastList notices={notices} dismiss={dismiss} />}
      </div>
    </Dialogs.Provider>
  );
}
export function LeadButton({
  title,
  kind = "lead",
  children,
  className = "btn primary",
}: {
  title: string;
  kind?: string;
  children: ReactNode;
  className?: string;
}) {
  const { open } = useDialog();
  return (
    <button
      type="button"
      className={className}
      onClick={() => open(kind, title)}
    >
      {children}
    </button>
  );
}
