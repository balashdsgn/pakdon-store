"use client";
import dynamic from "next/dynamic";
import Link from "@/components/ui/StoreLink";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Overlay } from "@/components/ui/Overlay";
import { useDialog } from "@/components/ui/state";
import type { Contacts } from "@/lib/api/types";
const LeadForm = dynamic(() =>
  import("../forms/LeadForm").then((m) => m.LeadForm),
);
export function Dialogs({ contacts }: { contacts: Contacts }) {
  const { active, close, toast } = useDialog();
  // Keep the last dialog mounted while it plays its closing animation;
  // unmounting at once made these popups vanish abruptly.
  const [shown, setShown] = useState(active);
  if (active && active !== shown) setShown(active);
  useEffect(() => {
    if (active) return;
    const t = setTimeout(() => setShown(null), 400);
    return () => clearTimeout(t);
  }, [active]);
  const current = active ?? shown;
  if (!current) return null;
  const { kind, detail } = current,
    c = contacts.company;
  const title =
    kind === "account"
      ? "Личный кабинет скоро появится"
      : kind === "chat"
        ? "Связаться с заводом"
        : kind === "company"
          ? "Реквизиты компании"
          : (detail ?? "Оставить заявку");
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Скопировано");
    } catch {
      toast("Скопируйте текст вручную");
    }
  }
  const info = [
    c.name,
    "ИНН " + c.inn,
    "КПП " + c.kpp,
    "ОГРН " + c.ogrn,
    c.legalAddress,
  ];
  return (
    <Overlay key={kind + title} open={!!active} title={title} onClose={close}>
      {kind === "account" ? (
        <div className="stack">
          <Image
            unoptimized
            src="/images/icons/user.svg"
            alt=""
            width={48}
            height={48}
          />
          <p>
            Пока оформите заказ без регистрации. Скидку 10% на первый заказ
            дадим по промокоду.
          </p>
          <Button tone="secondary" onClick={() => copy("PAK10")}>
            PAK10 · Скопировать
          </Button>
          <Link href="/catalog" className="btn primary" onClick={close}>
            Перейти в каталог
          </Link>
        </div>
      ) : kind === "chat" ? (
        <div className="stack">
          {Object.entries(contacts.messengers).map(([m, url]) => (
            <a
              className="btn secondary"
              href={url}
              key={m}
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ whatsapp: "WhatsApp", telegram: "Telegram", max: "MAX" }[m]}
            </a>
          ))}
          <a
            className="btn primary"
            href={"tel:+" + contacts.factories[0]?.phone.replace(/\D/g, "")}
          >
            Позвонить
          </a>
        </div>
      ) : kind === "company" ? (
        <div className="stack">
          {info.map((t) => (
            <p key={t}>{t}</p>
          ))}
          <Button onClick={() => copy(info.join("\n"))}>
            Скопировать реквизиты
          </Button>
        </div>
      ) : (
        <LeadForm key={title} title={title} kind={kind} />
      )}
    </Overlay>
  );
}
