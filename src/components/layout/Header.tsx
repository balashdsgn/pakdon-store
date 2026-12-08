"use client";
import Link from "next/link";
import Image from "next/image";
import { Popover } from "radix-ui";
import { useEffect, useState } from "react";
import type { Category, Contacts } from "@/lib/api/types";
import { cartTotal, useCart } from "@/store/cart";
import { Icon, Overlay, useDialog } from "@/components/ui";
import { money } from "@/lib/money";
import { Navigation } from "./Navigation";
import { SearchBox } from "./SearchBox";
export function Header({
  categories,
  contacts,
}: {
  categories: Category[];
  contacts: Contacts;
}) {
  const [menu, setMenu] = useState(false),
    [scrolled, setScrolled] = useState(false);
  const lines = useCart((s) => s.lines),
    { open } = useDialog(),
    total = cartTotal(lines);
  useEffect(() => {
    const cb = () => setScrolled(scrollY > 4);
    cb();
    window.addEventListener("scroll", cb, { passive: true });
    return () => window.removeEventListener("scroll", cb);
  }, []);
  const phone = (
    <Popover.Root>
      <Popover.Trigger className="phone-trigger">
        {contacts.factories[0]?.phone}
        <Icon name="down" size={14} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="phone-menu" sideOffset={8}>
          {contacts.factories.map((f) => (
            <a href={"tel:+" + f.phone.replace(/\D/g, "")} key={f.id}>
              <small>{f.city}</small>
              {f.phone}
            </a>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
  return (
    <>
      <header className={"site-head " + (scrolled ? "scrolled" : "")}>
        <div className="head-inner">
          <Link
            href="/"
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
            <button
              className="mobile-icon account"
              aria-label="Личный кабинет"
              onClick={() => open("account")}
            >
              <Icon name="user" />
            </button>
            <button
              className="mobile-icon"
              aria-label="Открыть меню"
              onClick={() => setMenu(true)}
            >
              <Icon name="menu" />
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
      <Overlay
        open={menu}
        onClose={() => setMenu(false)}
        title="Меню"
        placement="menu"
      >
        <div className="menu-top">
          {phone}
          <button
            aria-label="Личный кабинет"
            onClick={() => {
              setMenu(false);
              open("account");
            }}
          >
            <Icon name="user" />
          </button>
        </div>
        <SearchBox onNavigate={() => setMenu(false)} />
        <Navigation
          contacts={contacts}
          categories={categories}
          onChoose={() => setMenu(false)}
        />
      </Overlay>
    </>
  );
}
