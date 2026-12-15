"use client";
import { useId, useLayoutEffect, useRef, useState } from "react";
import type { Characteristic, Product, ProductVariant } from "@/lib/api/types";
import { productSpecs } from "@/lib/catalog/variant";
import { Icon } from "@/components/ui/Icon";
import { Stat } from "@/components/ui/Stat";
import { VariantValue } from "./VariantValue";
import { typo } from "@/lib/format/typo";

function Rows({ rows }: { rows: Characteristic[] }) {
  return (
    <dl>
      {rows.map((row, i) => (
        <Stat key={row.label + i} label={row.label} value={row.value} />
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
  const region = useRef<HTMLDivElement>(null),
    content = useRef<HTMLDivElement>(null);
  const specs = productSpecs(variant),
    rest = specs.slice(4);
  useLayoutEffect(() => {
    const outer = region.current,
      inner = content.current;
    if (!outer || !inner) return;
    const measure = () => {
      const row = inner.querySelector("dl > div");
      const peek = row ? row.getBoundingClientRect().height * 0.86 : 0;
      outer.style.height = (expanded ? inner.offsetHeight : peek) + "px";
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [expanded, variant.id]);
  return (
    <>
      <section className="detail-specs">
        <h2>
          <span className="specs-full-title">Описание и характеристики</span>
          <span className="specs-short-title">Характеристики</span>
        </h2>
        <p>{typo(product.description)}</p>
        <VariantValue version={variant.id}>
          <Rows rows={specs.slice(0, 4)} />
        </VariantValue>
        {rest.length > 0 && (
          <div className="specs-disclosure" data-expanded={expanded}>
            <div
              ref={region}
              id={id}
              className="specs-fog"
              aria-hidden={!expanded}
            >
              <div ref={content}>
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
      <div
        className="certificates bleed-scroll"
        aria-label="Сертификаты"
        data-edge-ok=""
      >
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
