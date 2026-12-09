"use client";
import Link from "@/components/ui/StoreLink";
import { Button } from "./Button";
export function ErrorView({
  reset,
  phone,
}: {
  reset: () => void;
  phone?: string;
}) {
  return (
    <div className="surface empty-state">
      <h1>Что-то пошло не так</h1>
      <p>Мы уже разбираемся. Попробуйте обновить страницу.</p>
      <div className="row">
        <Button onClick={reset}>Обновить</Button>
        <Link className="btn secondary" href="/">
          На главную
        </Link>
      </div>
      {phone && <a href={"tel:+" + phone.replace(/\D/g, "")}>{phone}</a>}
    </div>
  );
}
