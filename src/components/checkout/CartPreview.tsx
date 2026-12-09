"use client";
import { useCart } from "@/store/cart";
import { formatLineQuantity } from "@/lib/format/pack";
import { money } from "@/lib/money";
import { linePrices } from "@/lib/checkout/pricing";
import { typo } from "@/lib/format/typo";
import Link from "@/components/ui/StoreLink";
import { ProductRail } from "@/components/catalog/ProductRail";
import type { ProductListItem } from "@/lib/api/types";
export function LoadingCart() {
  const lines = useCart((s) => s.lines);
  const rows = lines.length ? lines : Array.from({ length: 4 }, () => null);
  const subtotal = lines.reduce(
    (amount, line) => amount + linePrices(line).total,
    0,
  );
  return (
    <div
      className="ck-grid ck-preview"
      inert
      aria-hidden="true"
      aria-busy="true"
      aria-label="Загружаем корзину"
    >
      <div className="ck-main">
        <section className="ck-panel ck-method-panel">
          <h2>Способ получения</h2>
          <div className="ck-skeleton ck-skeleton-line" />
        </section>
      </div>
      <aside className="ck-panel ck-summary">
        <h2>Состав заказа</h2>
        <ul
          className="ck-lines"
          data-placeholder={lines.length ? undefined : true}
        >
          {rows.map((line, index) => (
            <li key={line?.id ?? index} className="ck-preview-row">
              <div className="ck-line-front">
                <div className="ck-line-body">
                  <p>
                    {line ? (
                      typo(line.shortName || line.name)
                    ) : (
                      <span className="ck-skeleton ck-preview-name">
                        &nbsp;
                      </span>
                    )}
                  </p>
                  <small>
                    {line ? (
                      formatLineQuantity(line, line.packs)
                    ) : (
                      <span className="ck-skeleton ck-preview-quantity">
                        &nbsp;
                      </span>
                    )}
                  </small>
                  <div className="ck-line-lower">
                    <span
                      className="stepper stepper--line light ck-skeleton"
                      aria-hidden="true"
                    />
                    <strong>
                      {line ? money(linePrices(line).total) : " "}
                    </strong>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="ck-total">
          <span>Итого</span>
          <strong>{lines.length ? money(subtotal) : " "}</strong>
        </div>
      </aside>
    </div>
  );
}
export function EmptyCart({ popular }: { popular: ProductListItem[] }) {
  return (
    <>
      <section className="ck-panel ck-empty">
        <h1>В корзине пока пусто</h1>
        <p>
          Добавьте товары из каталога или рассчитайте пакет под свой размер.
        </p>
        <div>
          <Link className="ck-button" href="/catalog">
            Перейти в каталог
          </Link>
          <Link className="ck-button soft" href="/calculator">
            Калькулятор пакетов
          </Link>
        </div>
      </section>
      <ProductRail priority title="Самые популярные" products={popular} />
    </>
  );
}
