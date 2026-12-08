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
type Active = { kind: string; detail?: string };
type Notice = { message: string; undo?: () => void };
type Actions = {
  productCategory: string | null;
  setProductCategory: (category: string | null) => void;
  open: (kind: string, detail?: string) => void;
  close: () => void;
  toast: (message: string, undo?: () => void) => void;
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
export function UiProvider({ children }: { children: ReactNode }) {
  const [productCategory, setProductCategory] = useState<string | null>(null);
  const [active, setActive] = useState<Active | null>(null),
    [notice, setNotice] = useState<Notice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useCallback((message: string, undo?: () => void) => {
    if (timer.current) clearTimeout(timer.current);
    setNotice({ message, undo });
    timer.current = setTimeout(() => setNotice(null), 5000);
  }, []);
  useEffect(() => {
    const offline = () => toast("Нет соединения с интернетом");
    window.addEventListener("offline", offline);
    return () => {
      window.removeEventListener("offline", offline);
      if (timer.current) clearTimeout(timer.current);
    };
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
      <div className="toast-region" role="status" aria-live="polite">
        {notice && (
          <div className="toast">
            {notice.message}
            {notice.undo && (
              <button
                type="button"
                onClick={() => {
                  notice.undo?.();
                  setNotice(null);
                }}
              >
                Отменить
              </button>
            )}
          </div>
        )}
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
