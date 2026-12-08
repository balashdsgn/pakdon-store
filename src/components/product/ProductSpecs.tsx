"use client";
import { useId, useState } from "react";
import type { Characteristic, Product, ProductVariant } from "@/lib/api/types";
import { productSpecs } from "@/lib/catalog/variant";
import { Icon } from "@/components/ui";

function Rows({ rows }: { rows: Characteristic[] }) {
  return (
    <dl>
      {rows.map((row, i) => (
        <div key={`${row.label}-${i}`}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function ProductSpecs({
  product,
  variant,
}: {
  product: Product;
  variant: ProductVariant;
}) {
  const [expanded, setExpanded] = useState(false),
    id = useId();
  const specs = productSpecs(variant),
    rest = specs.slice(4);
  return (
    <>
      <section className="detail-specs">
        <h2>Описание и характеристики</h2>
        <p>{product.description}</p>
        <Rows rows={specs.slice(0, 4)} />
        {rest.length > 0 && (
          <div className="specs-disclosure" data-expanded={expanded}>
            <div className="specs-preview" aria-hidden="true">
              <Rows rows={rest.slice(0, 2)} />
            </div>
            <div
              id={id}
              className="specs-expand"
              aria-hidden={!expanded}
              inert={!expanded}
            >
              <div>
                <Rows rows={rest} />
              </div>
            </div>
            <button
              type="button"
              className="specs-toggle"
              aria-expanded={expanded}
              aria-controls={id}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "Свернуть" : "Показать полностью"}
              <Icon name="down" size={16} />
            </button>
          </div>
        )}
      </section>
      <div className="certificates bleed-scroll" aria-label="Сертификаты">
        <div className="certificate-track">
          {product.certificates.map((c) => (
            <button
              type="button"
              aria-disabled="true"
              tabIndex={-1}
              key={c.fileUrl}
            >
              <Icon name="file" size={30} />
              <span>{c.title}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
