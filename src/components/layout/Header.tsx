"use client";
import Link from "next/link";
import { flushSync } from "react-dom";
import Image from "next/image";
import { Dialog } from "radix-ui";
import { useRef, useState, type CSSProperties } from "react";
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
    [phones, setPhones] = useState(false),
    [anchor, setAnchor] = useState<CSSProperties>({});
  const head = useRef<HTMLElement>(null),
    burger = useRef<HTMLButtonElement>(null),
    phoneSource = useRef<HTMLElement | null>(null),
    redirectingFocus = useRef(false);
  const { open, active, toast } = useDialog(),
    total = cartTotal(useCart((s) => s.lines));
  useScrollDirection(head, menu || phones || !!active);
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
  function openMenu() {
    const rect = burger.current?.getBoundingClientRect();
    if (rect)
      setAnchor({
        "--trigger-top": rect.top + "px",
        "--trigger-right": innerWidth - rect.right + "px",
        "--trigger-w": rect.width + "px",
        "--trigger-h": rect.height + "px",
      } as CSSProperties);
    setMenu(true);
  }
  return (
    <>
      <header ref={head} className="site-head">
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
            {account(false)}
            <button
              ref={burger}
              type="button"
              className="mobile-icon burger-button"
              aria-label="Открыть меню"
              aria-expanded={menu}
              onClick={openMenu}
            >
              <Bars open={menu} />
            </button>
          </div>
          <SearchBox />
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
      <Dialog.Root open={menu} onOpenChange={setMenu}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay menu-overlay" />
          <Dialog.Content
            className="dialog menu-dialog"
            style={anchor}
            aria-describedby={undefined}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              if (!redirectingFocus.current)
                burger.current?.focus({ preventScroll: true });
              redirectingFocus.current = false;
            }}
          >
            <Dialog.Title className="sr-only">Меню</Dialog.Title>
            <div className="menu-top">
              {phone}
              {account(true)}
            </div>
            <button
              className="mobile-icon burger-copy"
              type="button"
              aria-label="Закрыть меню"
              onClick={() => setMenu(false)}
            >
              <Bars open={menu} />
            </button>
            <div className="menu-body">
              <button
                type="button"
                className="searchbox menu-search-open"
                aria-label="Поиск по магазину"
                onClick={() => {
                  redirectingFocus.current = true;
                  flushSync(() => setMenu(false));
                  head.current
                    ?.querySelector<HTMLInputElement>("input")
                    ?.focus({ preventScroll: true });
                }}
              >
                <Icon name="search" size={20} />
                <span>Поиск по магазину</span>
              </button>
              <Navigation
                contacts={contacts}
                categories={categories}
                onChoose={() => setMenu(false)}
              />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Overlay
        open={phones}
        title="Позвонить на завод"
        onClose={() => {
          setPhones(false);
          phoneSource.current?.focus({ preventScroll: true });
        }}
      >
        <div className="phone-factories">
          {contacts.factories.map((f) => (
            <div key={f.id}>
              <strong>{f.city}</strong>
              <a href={"tel:+" + f.phone.replace(/\D/g, "")}>{f.phone}</a>
              <small>{contacts.company.schedule}</small>
              <span>
                <a
                  className="btn secondary small"
                  href={"tel:+" + f.phone.replace(/\D/g, "")}
                >
                  Позвонить
                </a>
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
              </span>
            </div>
          ))}
        </div>
      </Overlay>
    </>
  );
}
