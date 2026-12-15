"use client";
import { createContext, useContext } from "react";
import { useCart } from "@/store/cart";
import { Icon } from "@/components/ui/Icon";
import { money } from "@/lib/money";
import { linePrices } from "@/lib/checkout/pricing";
import { typo } from "@/lib/format/typo";
import Link from "@/components/ui/StoreLink";
import { ProductRail } from "@/components/catalog/ProductRail";
import type { ProductListItem } from "@/lib/api/types";
import type { DeliveryMethod } from "@/lib/schemas/checkout";
import MethodCards, { deliveryLabels } from "./MethodCards";
import { MapPreview } from "./MapPreview";

// Keep the initial pickup address visible through hydration and the lazy
// checkout import. Customers with a saved draft get the generic placeholder.
export const InitialPickup = createContext<
  | {
      address: string;
      methods: readonly DeliveryMethod[];
    }
  | undefined
>(undefined);

export function LoadingCart() {
  const pickup = useContext(InitialPickup);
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
          {pickup && (
            <div className="ck-preview-pickup">
              <MethodCards
                name="delivery"
                legend="Способ получения"
                values={pickup.methods}
                labels={deliveryLabels}
                selected="factory_pickup"
                onChange={() => {}}
              />
              <div className="ck-fields">
                <div className="form-control">
                  <div className="form-select" data-filled="true">
                    <span className="form-field-label">Адрес завода</span>
                    <span className="form-select-value">
                      {typo(pickup.address)}
                    </span>
                    <Icon name="down" size={20} />
                  </div>
                </div>
                <div className="ck-map">
                  <MapPreview />
                </div>
              </div>
            </div>
          )}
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
                <span className="ck-photo ck-skeleton" />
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
