"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Accordion, Tooltip } from "radix-ui";
import type { Product, ProductListItem, ProductVariant } from "@/lib/api/types";
import { money } from "@/lib/money";
import { toCartLine } from "@/lib/pricing/cart-line";
import { lineUnitPrice } from "@/lib/pricing/calculator";
import { useCart } from "@/store/cart";
import { Icon, Button, BottomBar, useDialog, Stepper } from "@/components/ui";
import { AddToCart } from "@/components/catalog/AddToCart";
import { badges } from "@/components/catalog/ProductCard";
const Fullscreen = dynamic(
  () => import("./FullscreenGallery").then((m) => m.FullscreenGallery),
  { ssr: false },
);
import { hasProductOrigin } from "@/lib/product-navigation";
function chosen(p: Product, params: URLSearchParams) {
  const fallback = p.variants.find((v) => v.available) ?? p.variants[0]!;
  const id = params.get("v");
  if (id) return p.variants.find((v) => v.id === id) ?? fallback;
  const entries = [...params.entries()]
    .map(
      ([key, v]) =>
        [key === "w" ? "width" : key === "l" ? "length" : key, v] as const,
    )
    .filter(([k]) => p.variantAxes.some((a) => a.code === k));
  return entries.length
    ? (p.variants.find((v) =>
        entries.every(([k, val]) => v.options[k] === val),
      ) ?? fallback)
    : fallback;
}
export function ProductView({ product: p }: { product: Product }) {
  const router = useRouter(),
    { toast, open, setProductCategory } = useDialog();
  const [v, setV] = useState(() => chosen(p, new URLSearchParams())),
    [photo, setPhoto] = useState(0),
    [full, setFull] = useState(false),
    [sticky, setSticky] = useState(false),
    [expanded, setExpanded] = useState(false);
  const buy = useRef<HTMLDivElement>(null),
    touch = useRef<number | null>(null),
    swiped = useRef(false);
  const qty = useCart((s) => s.lines.find((x) => x.id === v.id)?.packs ?? 0);
  useEffect(() => {
    setProductCategory(p.categoryId);
    return () => setProductCategory(null);
  }, [p.categoryId, setProductCategory]);
  useEffect(() => {
    const read = () => {
      setV(chosen(p, new URLSearchParams(location.search)));
      setPhoto(0);
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [p]);
  useEffect(() => {
    const el = buy.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry)
          setSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { rootMargin: "-80px 0px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const pick = useCallback((next: ProductVariant) => {
    setV(next);
    setPhoto(0);
    const params = new URLSearchParams();
    if (next.options.width) params.set("w", next.options.width);
    if (next.options.length) params.set("l", next.options.length);
    if (next.options.valve) params.set("valve", next.options.valve);
    params.set("v", next.id);
    history.replaceState(null, "", "?" + params);
  }, []);
  const item: ProductListItem = {
    ...p,
    ...{
      name: v.name,
      variantId: v.id,
      variantExternalId1C: v.externalId1C,
      article: v.article,
      href: "/product/" + p.slug,
      options: v.options,
      images: v.images,
      pricePerUnit: v.pricePerUnit,
      packQty: v.packQty,
      inStock: v.available,
    },
  };
  const line = toCartLine(item);
  const unitPrice = lineUnitPrice(v.pricePerUnit, qty, p.priceTiers),
    packPrice = money(unitPrice * v.packQty, 0);
  const current = v.images[photo] ?? v.images[0];
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: v.name, url: location.href });
      } else {
        await navigator.clipboard.writeText(location.href);
        toast("Ссылка скопирована");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        toast("Скопируйте ссылку из адресной строки");
    }
  }
  const specs = [
    ...v.characteristics,
    ...p.characteristics.filter(
      (c) => !v.characteristics.some((x) => x.label === c.label),
    ),
  ];
  return (
    <>
      <div className="product-panel">
        <div className="gallery">
          <div className="thumbs">
            {v.images.map((i, n) => (
              <button
                type="button"
                key={i.src}
                aria-label={"Фото " + (n + 1)}
                aria-pressed={n === photo}
                onClick={() => setPhoto(n)}
              >
                <Image src={i.src} width={80} height={80} alt="" />
              </button>
            ))}
          </div>
          <div className="main-photo">
            <button
              type="button"
              className="photo-open"
              aria-label="Открыть фотографии товара"
              onTouchStart={(e) => {
                touch.current = e.touches[0]?.clientX ?? null;
                swiped.current = false;
              }}
              onTouchEnd={(e) => {
                const x = e.changedTouches[0]?.clientX;
                if (
                  x !== undefined &&
                  touch.current !== null &&
                  Math.abs(x - touch.current) > 30
                ) {
                  setPhoto(
                    (photo + (x < touch.current ? 1 : -1) + v.images.length) %
                      v.images.length,
                  );
                  swiped.current = true;
                }
              }}
              onClick={() => {
                if (!swiped.current) setFull(true);
                swiped.current = false;
              }}
            >
              {current && (
                <Image
                  src={current.src}
                  alt={current.alt}
                  preload
                  fill
                  sizes="(max-width:767px) 94vw,(max-width:1199px) 45vw,32vw"
                />
              )}
            </button>
            <div className="photo-tools">
              <button
                aria-label="Назад в каталог"
                className="icon-btn"
                onClick={() => {
                  try {
                    if (hasProductOrigin() && history.length > 1) {
                      router.back();
                      return;
                    }
                  } catch {}
                  router.push("/catalog/" + p.categoryId);
                }}
              >
                <Icon name="left" />
              </button>
              <button
                className="icon-btn"
                aria-label="Поделиться"
                onClick={share}
              >
                <Icon name="share" />
              </button>
            </div>
          </div>
        </div>
        <div className="product-info">
          <div className="product-heading">
            <h1>{p.name}</h1>
            <p className="muted">
              {v.packQty.toLocaleString("ru-RU")} {p.unit}. / {p.packUnitLabel}
            </p>
          </div>
          <div className="detail-price">
            {money(unitPrice)}{" "}
            {v.oldPricePerUnit && <del>{money(v.oldPricePerUnit)}</del>}
          </div>
          <div className="row product-badges">
            {v.badges.map((b) => (
              <span className="badge" key={b}>
                {badges[b]}
              </span>
            ))}
            <Tooltip.Provider delayDuration={100}>
              {p.priceTiers.map((t) => (
                <Tooltip.Root key={t.minPacks}>
                  <Tooltip.Trigger
                    className={"badge " + t.tone}
                    aria-label={
                      t.label + " · скидка " + t.discountPercent + "%"
                    }
                  >
                    {t.label}
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content className="tip" sideOffset={4}>
                      −{t.discountPercent}% при заказе от {t.minPacks} упаковок
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
              ))}
            </Tooltip.Provider>
          </div>
          <div className="detail-actions" ref={buy}>
            <AddToCart
              line={line}
              available={v.available}
              long
              showLink
              label={p.packUnitLabel}
            />
            <button
              type="button"
              className="icon-btn"
              onClick={share}
              aria-label="Поделиться товаром"
            >
              <Icon name="share" />
            </button>
          </div>
          <div className="variants">
            {p.variantAxes
              .filter((a) => a.values.length > 1)
              .map((axis) => {
                const ai = p.variantAxes.indexOf(axis);
                return (
                  <fieldset key={axis.code}>
                    <legend>
                      {axis.label}
                      {axis.unit ? " (" + axis.unit + ")" : ""}
                    </legend>
                    <div className="segments">
                      {axis.values.map((o) => {
                        const candidates = p.variants.filter(
                          (x) =>
                            x.available &&
                            x.options[axis.code] === o.value &&
                            p.variantAxes
                              .slice(0, ai)
                              .every(
                                (a) => x.options[a.code] === v.options[a.code],
                              ),
                        );
                        const score = (x: ProductVariant) =>
                          Object.keys(x.options).filter(
                            (k) => x.options[k] === v.options[k],
                          ).length;
                        const best = candidates.sort(
                          (a, b) => score(b) - score(a),
                        )[0];
                        return (
                          <button
                            key={o.value}
                            type="button"
                            className="segment"
                            disabled={!best}
                            aria-pressed={v.options[axis.code] === o.value}
                            onClick={() => best && pick(best)}
                          >
                            {o.label}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}
          </div>
          <section className="detail-specs">
            <h2>Описание и характеристики</h2>
            <p>{p.description}</p>
            <dl>
              {specs.slice(0, 4).map((s, i) => (
                <div key={s.label + i}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
            <Accordion.Root
              type="single"
              collapsible
              value={expanded ? "all" : ""}
              onValueChange={(v) => setExpanded(!!v)}
            >
              <Accordion.Item value="all">
                <Accordion.Content className="extra-specs">
                  <dl>
                    {specs.slice(4).map((s, i) => (
                      <div key={s.label + i}>
                        <dt>{s.label}</dt>
                        <dd>{s.value}</dd>
                      </div>
                    ))}
                    <div>
                      <dt>Артикул</dt>
                      <dd>{v.article}</dd>
                    </div>
                  </dl>
                </Accordion.Content>
                <Accordion.Header>
                  <Accordion.Trigger className="btn secondary small">
                    {expanded ? "Свернуть" : "Показать полностью"}{" "}
                    <Icon name="down" size={14} />
                  </Accordion.Trigger>
                </Accordion.Header>
              </Accordion.Item>
            </Accordion.Root>
          </section>
          <div className="certificates">
            {p.certificates.map((c) => (
              <a
                href={c.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                key={c.fileUrl}
              >
                <Icon name="file" />
                {c.title}
              </a>
            ))}
          </div>
        </div>
      </div>
      {sticky && (
        <div className="product-sticky">
          {current && (
            <Image src={v.images[0]!.src} alt="" width={60} height={60} />
          )}
          <div>
            <b>{p.name}</b>
            <small>
              {v.packQty.toLocaleString("ru-RU")} {p.unit}. / {p.packUnitLabel}
            </small>
          </div>
          <AddToCart line={line} available={v.available} long />
        </div>
      )}
      <BottomBar className="product-bottom">
        {!v.available ? (
          <Button onClick={() => open("lead", "Под заказ · " + v.name)}>
            Под заказ
          </Button>
        ) : qty ? (
          <>
            <Stepper
              value={qty}
              onChange={(n) => {
                useCart.getState().setQuantity(v.id, n);
                if (!n)
                  toast("Товар удалён", () =>
                    useCart.getState().add(line, qty),
                  );
              }}
              label={p.packUnitLabel}
            />
            <Link href="/cart">
              {packPrice} / {p.packUnitLabel} · В корзину
            </Link>
          </>
        ) : (
          <Button
            onClick={() => {
              useCart.getState().add(line, 1);
              toast("Товар добавлен в корзину");
            }}
          >
            В корзину · {packPrice}
          </Button>
        )}
      </BottomBar>
      {full && (
        <Fullscreen
          images={v.images}
          initial={photo}
          onClose={() => setFull(false)}
        />
      )}
    </>
  );
}
