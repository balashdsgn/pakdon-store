"use client";
import Link from "@/components/ui/StoreLink";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { Category, Contacts } from "@/lib/api/types";
import { cartTotal, useCart } from "@/store/cart";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/Button";
import { Overlay } from "@/components/ui/Overlay";
import { useDialog } from "@/components/ui/state";
import { money } from "@/lib/money";
import { Navigation } from "./Navigation";
import { SearchBox } from "./SearchBox";
function Bars({ open }: { open: boolean }) {
  return (
    <span className="burger-bars" data-open={open} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
export function Header({
  categories,
  contacts,
}: {
  categories: Pick<Category, "slug" | "name" | "productCount">[];
  contacts: Contacts;
}) {
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed"),
    [phones, setPhones] = useState(false);
  const menu = phase === "open",
    present = phase !== "closed";
  const [destination, setDestination] = useState<string | null>(null);
  const closeMenu = useCallback(() => {
    setDestination(null);
    setPhase((current) => (current === "closed" ? current : "closing"));
  }, []);
  const head = useRef<HTMLElement>(null),
    panel = useRef<HTMLDivElement>(null),
    burger = useRef<HTMLButtonElement>(null),
    phoneSource = useRef<HTMLElement | null>(null),
    redirectingFocus = useRef(false);
  const { open, toast } = useDialog(),
    total = cartTotal(useCart((s) => s.lines));
  useLayoutEffect(() => {
    const header = head.current;
    if (!header) return;
    const inner = header.querySelector<HTMLElement>(".head-inner")!;
    const search = inner.querySelector<HTMLElement>(".searchbox")!;
    const root = document.documentElement;
    const measure = () => {
      if (!header.offsetHeight) return;
      root.style.setProperty("--head-h", `${header.offsetHeight}px`);
      root.style.setProperty("--head-top-h", `${search.offsetTop}px`);
      if (panel.current)
        header.style.setProperty("--menu-h", `${panel.current.offsetHeight}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    if (panel.current) observer.observe(panel.current);
    measure();
    return () => observer.disconnect();
  }, [present]);
  useEffect(() => {
    const root = document.documentElement;
    const mobile = matchMedia("(width < 75em)");
    const scrollPosition = () =>
      Math.max(
        0,
        Math.min(window.scrollY, root.scrollHeight - root.clientHeight),
      );
    let previous = scrollPosition();
    const onScroll = () => {
      if (!mobile.matches) return;
      const y = scrollPosition();
      if (Math.abs(y - previous) < 2 && y !== 0) return;
      const upward = y < previous;
      previous = y;
      if (
        root.dataset.productSheet === "open" ||
        root.dataset.search === "open" ||
        head.current?.querySelector("#mobile-menu")
      )
        return;
      root.toggleAttribute("data-head-revealed", upward || y === 0);
    };
    const reset = () => {
      previous = scrollPosition();
      root.removeAttribute("data-head-revealed");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    mobile.addEventListener("change", reset);
    return () => {
      window.removeEventListener("scroll", onScroll);
      mobile.removeEventListener("change", reset);
      reset();
    };
  }, []);
  const path = usePathname();
  useEffect(() => {
    if (!menu || !destination || path !== destination) return;
    const main = document.getElementById("main");
    if (!main) return;
    let frame = 0,
      pause = 0;
    const observer = new MutationObserver(ready);
    function ready() {
      const content = main?.querySelector(
        `[data-menu-page="${CSS.escape(destination!)}"]`,
      );
      if (!content?.getClientRects().length) return;
      observer.disconnect();
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          pause = window.setTimeout(
            closeMenu,
            matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 100,
          );
        });
      });
    }
    observer.observe(main, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-menu-page"],
    });
    ready();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(pause);
    };
  }, [menu, destination, path, closeMenu]);
  useLayoutEffect(() => {
    if (phase === "open") {
      panel.current
        ?.querySelector<HTMLAnchorElement>(".nav-title")
        ?.focus({ preventScroll: true });
      return;
    }
    if (phase !== "closing") return;
    const finish = () => {
      setPhase("closed");
      if (!redirectingFocus.current)
        burger.current?.focus({ preventScroll: true });
      redirectingFocus.current = false;
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    const el = panel.current!;
    const completed = (event: AnimationEvent) => {
      if (event.target === el) finish();
    };
    el.addEventListener("animationend", completed);
    const motion = getComputedStyle(el).animationDuration;
    const fallback = setTimeout(
      finish,
      parseFloat(motion) * (motion.endsWith("ms") ? 1 : 1000) + 35,
    );
    return () => {
      clearTimeout(fallback);
      el.removeEventListener("animationend", completed);
    };
  }, [phase]);
  useEffect(() => {
    if (!menu) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (
        event.key !== "Tab" ||
        !panel.current?.contains(document.activeElement)
      )
        return;
      const stops = [
        ...panel.current.querySelectorAll<HTMLElement>(
          "a[href],button:not(:disabled)",
        ),
      ].filter((node) => node.getClientRects().length);
      const first = stops[0],
        last = stops.at(-1);
      const next =
        event.shiftKey && document.activeElement === first
          ? last
          : !event.shiftKey && document.activeElement === last
            ? first
            : null;
      if (next) {
        event.preventDefault();
        next.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", key);
    window.addEventListener("popstate", closeMenu);
    return () => {
      document.removeEventListener("keydown", key);
      window.removeEventListener("popstate", closeMenu);
    };
  }, [menu, closeMenu]);
  function toggleMenu() {
    if (menu) {
      closeMenu();
      return;
    }
    setDestination(null);
    const header = head.current;
    if (!present && header)
      header.style.setProperty(
        "--menu-pin-top",
        `${header.getBoundingClientRect().top}px`,
      );
    setPhase("open");
  }
  const phone = (
    <button
      className="phone-trigger"
      type="button"
      aria-expanded={phones}
      onClick={(e) => {
        phoneSource.current = menu ? burger.current : e.currentTarget;
        redirectingFocus.current = menu;
        if (menu) closeMenu();
        setPhones(true);
      }}
    >
      {contacts.factories[0]?.phone}
      <Icon name="down" size={20} />
    </button>
  );
  const account = (close: boolean) => (
    <button
      type="button"
      className="mobile-icon account"
      aria-label="Личный кабинет"
      onClick={() => {
        if (close) {
          redirectingFocus.current = true;
          closeMenu();
        }
        open("account");
      }}
    >
      <Icon name="user" />
    </button>
  );
  useEffect(() => {
    if (!present) return;
    const background = [
      ...document.querySelectorAll<HTMLElement>(
        ".site-grid,.footer,.floating-dock",
      ),
    ];
    const restore = background.map((el) => el.inert);
    background.forEach((el) => {
      el.inert = true;
    });
    const mq = matchMedia("(min-width:1200px)");
    const resize = () => {
      if (mq.matches) closeMenu();
    };
    mq.addEventListener("change", resize);
    return () => {
      background.forEach((el, i) => {
        el.inert = restore[i] ?? false;
      });
      mq.removeEventListener("change", resize);
    };
  }, [present, closeMenu]);
  return (
    <>
      <header
        ref={head}
        className="site-head"
        data-menu-open={menu}
        onFocusCapture={(e) => {
          if (menu && e.target instanceof HTMLInputElement) {
            redirectingFocus.current = true;
            closeMenu();
          }
        }}
      >
        <div className="head-inner">
          <Link
            href="/"
            transitionTypes={["nav-back"]}
            className="brand-link"
            aria-label="ПолиАэрПак-Дон, главная"
          >
            <Image
              unoptimized
              src="/images/brand/header-2x.webp"
              width={240}
              height={37}
              alt="ПолиАэрПак-Дон"
            />
          </Link>
          <div className="mobile-tools">
            {phone}
            {account(menu)}
            <button
              ref={burger}
              type="button"
              className="mobile-icon burger-button"
              aria-label={menu ? "Закрыть меню" : "Открыть меню"}
              aria-controls="mobile-menu"
              aria-expanded={menu}
              onClick={toggleMenu}
            >
              <Bars open={menu} />
            </button>
          </div>
          <SearchBox
            phone={contacts.factories[0]?.phone}
            onPhones={() => setPhones(true)}
          />
          <button
            className="btn secondary head-account"
            onClick={() => open("account")}
          >
            <Icon name="user" />
            Личный кабинет
          </button>
          <Link
            className="btn primary head-cart"
            href="/cart"
            intent
            scroll={false}
            aria-label={total ? "Корзина, " + money(total, 0) : "Корзина"}
          >
            <Icon name="cart" />
            <span key={total} className="bump">
              {total ? money(total, 0) : "Корзина"}
            </span>
          </Link>
        </div>
        {present && (
          <div
            ref={panel}
            className="dialog menu-dialog"
            id="mobile-menu"
            role="dialog"
            aria-label="Меню"
            data-state={menu ? "open" : "closed"}
            inert={!menu}
          >
            <div className="menu-body scroll-area">
              <Navigation
                contacts={contacts}
                categories={categories}
                onChoose={setDestination}
              />
            </div>
          </div>
        )}
      </header>
      {present && <div className="menu-head-space" aria-hidden="true" />}
      <div
        className="menu-scrim"
        data-open={menu}
        aria-hidden="true"
        onClick={() => closeMenu()}
      />
      <Overlay
        open={phones}
        title="Связаться с заводом"
        onClose={() => {
          setPhones(false);
          phoneSource.current?.focus({ preventScroll: true });
        }}
      >
        <div className="phone-factories">
          {contacts.factories.map((f) => (
            <div key={f.id}>
              <strong>{f.city}</strong>
              <div className="phone-number">
                <a href={"tel:+" + f.phone.replace(/\D/g, "")}>{f.phone}</a>
                <IconButton
                  icon="copy"
                  label={"Скопировать номер · " + f.city}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(f.phone);
                      toast("Номер скопирован");
                    } catch {
                      toast(f.phone);
                    }
                  }}
                />
              </div>
              <small>
                Пн–Пт: 9:00–17:00
                <br />
                Сб–Вс: выходной
              </small>
              <a
                className="btn primary small phone-call"
                href={"tel:+" + f.phone.replace(/\D/g, "")}
              >
                Позвонить
              </a>
            </div>
          ))}
        </div>
      </Overlay>
    </>
  );
}
