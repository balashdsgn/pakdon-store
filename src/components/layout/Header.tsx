"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import type { Category, Contacts } from "@/lib/api/types";
import { cartTotal, useCart } from "@/store/cart";
import { Icon, IconButton, Overlay, useDialog } from "@/components/ui";
import { money } from "@/lib/money";
import { Navigation } from "./Navigation";
import { SearchBox } from "./SearchBox";
import { useScrollDirection } from "./useScrollDirection";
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
  categories: Category[];
  contacts: Contacts;
}) {
  const [menu, setMenu] = useState(false),
    [phones, setPhones] = useState(false);
  const head = useRef<HTMLElement>(null),
    burger = useRef<HTMLButtonElement>(null),
    phoneSource = useRef<HTMLElement | null>(null),
    redirectingFocus = useRef(false);
  const { open, active, toast } = useDialog(),
    total = cartTotal(useCart((s) => s.lines));
  useScrollDirection(head, menu || phones || !!active);
  const path = usePathname();
  const [destination, setDestination] = useState<string | null>(null);
  useEffect(() => {
    if (!menu || path !== destination) return;
    const timeout = setTimeout(() => setMenu(false), 80);
    return () => clearTimeout(timeout);
  }, [menu, path, destination]);
  function toggleMenu() {
    setDestination(null);
    if (!menu) {
      const root = document.documentElement;
      const offset = parseFloat(root.style.getPropertyValue("--head-offset"));
      root.style.setProperty("--menu-delay", offset > 1 ? "200ms" : "0ms");
    }
    setMenu(!menu);
  }
  const phone = (
    <button
      className="phone-trigger"
      type="button"
      aria-expanded={phones}
      onClick={(e) => {
        phoneSource.current = menu ? burger.current : e.currentTarget;
        redirectingFocus.current = menu;
        if (menu) setMenu(false);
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
          setMenu(false);
        }
        open("account");
      }}
    >
      <Icon name="user" />
    </button>
  );
  useEffect(() => {
    if (!menu) return;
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
      if (mq.matches) setMenu(false);
    };
    mq.addEventListener("change", resize);
    return () => {
      background.forEach((el, i) => {
        el.inert = restore[i] ?? false;
      });
      mq.removeEventListener("change", resize);
    };
  }, [menu]);
  return (
    <>
      <div className="mobile-header-space" aria-hidden="true" />
      <header
        ref={head}
        className="site-head"
        data-menu-open={menu}
        onFocusCapture={(e) => {
          if (menu && e.target instanceof HTMLInputElement) {
            redirectingFocus.current = true;
            setMenu(false);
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
              src="/images/brand/header.svg"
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
            aria-label={total ? "Корзина, " + money(total, 0) : "Корзина"}
          >
            <Icon name="cart" />
            <span key={total} className="bump">
              {total ? money(total, 0) : "Корзина"}
            </span>
          </Link>
        </div>
      </header>
      <div
        className="menu-scrim"
        data-open={menu}
        aria-hidden="true"
        onClick={() => setMenu(false)}
      />
      <Dialog.Root modal={false} open={menu} onOpenChange={setMenu}>
        <Dialog.Portal>
          <Dialog.Content
            className="dialog menu-dialog"
            id="mobile-menu"
            onInteractOutside={(event) => {
              if (head.current?.contains(event.target as Node))
                event.preventDefault();
            }}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
            }}
            aria-describedby={undefined}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              if (!redirectingFocus.current)
                burger.current?.focus({ preventScroll: true });
              redirectingFocus.current = false;
            }}
          >
            <Dialog.Title className="sr-only">Меню</Dialog.Title>
            <div className="menu-body scroll-area">
              <Navigation
                contacts={contacts}
                categories={categories}
                onChoose={setDestination}
              />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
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
