import { isPageAvailable } from "@/lib/page-availability";
import Image from "next/image";
import Link from "@/components/ui/StoreLink";
import type { Contacts } from "@/lib/api/types";
import { LeadButton } from "@/components/ui/state";
import { typo } from "@/lib/format/typo";
export function Footer({
  contacts,
  anchored = true,
}: {
  contacts: Contacts;
  anchored?: boolean;
}) {
  const c = contacts.company;
  return (
    <footer className="footer">
      <div className="footer-grid">
        <Link className="footer-brand" href="/">
          <Image
            unoptimized
            src="/images/brand/footer-2x.webp"
            loading="lazy"
            width={316}
            height={60}
            alt="ПолиАэрПак"
          />
        </Link>
        {contacts.factories.map((f) => (
          <section key={f.id}>
            <a
              className="rating"
              href={f.yandexUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Image
                unoptimized
                src="/images/icons/yandex.svg"
                alt=""
                width={41}
                height={41}
              />
              <span>
                <b>{f.city}</b>
                <small>
                  {f.rating.toLocaleString("ru-RU")}{" "}
                  <span className="stars" aria-label="звёзд">
                    ★★★★★
                  </span>{" "}
                  · {f.reviews} отзывов
                </small>
              </span>
            </a>
            <div>
              <small>Телефон</small>
              <a
                className="footer-tel"
                href={"tel:+" + f.phone.replace(/\D/g, "")}
              >
                {f.phone}
              </a>
            </div>
            <div>
              <small>Адрес</small>
              <p>{typo(f.address)}</p>
            </div>
          </section>
        ))}
        <section>
          {isPageAvailable("/about") && (
            <Link className="footer-link" href="/about">
              О компании
            </Link>
          )}
          <div>
            <small>Сотрудничество</small>
            <a className="footer-link" href={"mailto:" + c.email}>
              {c.email}
            </a>
          </div>
          <div>
            <small>Режим работы</small>
            <p>
              Пн–Пт с 9:00 до 17:00
              <br />
              Сб–Вс выходной
            </p>
          </div>
        </section>
      </div>
      <div className="footer-legal" id={anchored ? "company" : undefined}>
        <Link href="/privacy">Политика конфиденциальности</Link>
        <Link href="/personal-data">Обработка персональных данных</Link>
        <div className="footer-ids">
          <LeadButton
            kind="company"
            title="Реквизиты компании"
            className="text-button"
          >
            ИНН {c.inn}
          </LeadButton>
          <span>ОГРН {c.ogrn}</span>
        </div>
      </div>
    </footer>
  );
}
