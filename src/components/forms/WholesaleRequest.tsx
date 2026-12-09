"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Overlay } from "@/components/ui/Overlay";
import dynamic from "next/dynamic";
const LeadForm = dynamic(() => import("./LeadForm").then((m) => m.LeadForm));

const title = "Скачать каталог крупного опта";
const storageKey = "pad-wholesale-catalog-requested";
const RequestContext = createContext<{
  submitted: boolean;
  open: () => void;
  complete: () => void;
} | null>(null);

export function WholesaleRequest({ children }: { children: ReactNode }) {
  const [submitted, setSubmitted] = useState(false);
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<"form" | "thanks" | "repeat">("form");
  useEffect(() => {
    const sync = () => {
      try {
        setSubmitted(localStorage.getItem(storageKey) === "1");
      } catch {
        /* Storage can be disabled. */
      }
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function complete() {
    setSubmitted(true);
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      /* Keep state for this visit. */
    }
    setDialog("thanks");
    setOpen(true);
  }
  return (
    <RequestContext.Provider
      value={{
        submitted,
        complete,
        open: () => {
          setDialog(submitted ? "repeat" : "form");
          setOpen(true);
        },
      }}
    >
      {children}
      <Overlay
        open={open}
        title={
          dialog === "thanks"
            ? "Спасибо за заявку!"
            : dialog === "repeat"
              ? "Вы уже отправили заявку"
              : title
        }
        onClose={() => setOpen(false)}
      >
        {dialog === "form" ? (
          <LeadForm title={title} kind="wholesale" onSent={complete} />
        ) : (
          <div className="stack">
            <p>
              {dialog === "thanks"
                ? "Менеджер свяжется в течение 15 минут в рабочее время."
                : "Менеджер скоро позвонит."}
            </p>
            <a
              className="btn primary"
              href="/docs/wholesale-catalog.pdf"
              download
            >
              Скачать каталог PDF
            </a>
          </div>
        )}
      </Overlay>
    </RequestContext.Provider>
  );
}
export function CatalogTrigger() {
  const request = useContext(RequestContext)!;
  return (
    <button type="button" className="ed-primary" onClick={request.open}>
      Скачать каталог
    </button>
  );
}
export function CatalogForm() {
  const request = useContext(RequestContext)!;
  if (request.submitted) return null;
  return (
    <section className="ed-wholesale-card ed-download" id="catalog-request">
      <h2>Скачать каталог крупного опта</h2>
      <p>
        Оставьте телефон и выберите, как с вами связаться. После отправки заявки
        откроется PDF с ассортиментом и условиями поставки.
      </p>
      <LeadForm title={title} kind="wholesale" onSent={request.complete} />
    </section>
  );
}
