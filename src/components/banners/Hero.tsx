"use client";
import { bindShortWords } from "@/lib/format/typography";
import Image from "next/image";
import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Button, Icon, useDialog } from "@/components/ui";
import type { Banner } from "@/lib/api/site";
export function PromoBanner({
  banner,
  hero = false,
  priority = false,
}: {
  banner: Banner;
  hero?: boolean;
  priority?: boolean;
}) {
  const { open } = useDialog();
  return (
    <div
      className={
        "promo-banner " + (hero ? "hero-banner " : "") + "promo-" + banner.id
      }
    >
      <Image
        className="promo-art"
        src={banner.image}
        alt=""
        width={500}
        height={400}
        sizes="(max-width:767px) 50vw,28vw"
        preload={priority}
      />
      <div className="promo-copy">
        <h2>{bindShortWords(banner.title)}</h2>
        <p>{bindShortWords(banner.description)}</p>
      </div>
      <Button
        size="m"
        onClick={() =>
          open(
            banner.target,
            banner.id === "finance"
              ? "Отсрочка 0% до 30 дней"
              : "Условия доставки",
          )
        }
      >
        {banner.action}
      </Button>
    </div>
  );
}
export function Hero({ banners }: { banners: Banner[] }) {
  const [ref, api] = useEmblaCarousel({
    loop: true,
    align: "center",
    duration: 30,
  });
  const [paused, setPaused] = useState(false);
  const [selected, setSelected] = useState(0);
  useEffect(() => {
    if (!api) return;
    const sync = () => setSelected(api.selectedScrollSnap());
    sync();
    api.on("select", sync);
    return () => {
      api.off("select", sync);
    };
  }, [api]);
  useEffect(() => {
    if (
      !api ||
      paused ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(() => {
      if (!document.hidden) api.scrollNext();
    }, 6000);
    return () => clearInterval(timer);
  }, [api, paused]);
  return (
    <section
      className="hero-carousel"
      aria-label="Предложения завода"
      aria-roledescription="карусель"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <div ref={ref} className="hero-window" data-edge-ok="">
        <div className="hero-track">
          {banners.map((b, i) => (
            <div
              className="hero-slide"
              key={b.id}
              inert={i !== selected}
              aria-hidden={i !== selected}
            >
              <PromoBanner hero priority={!i} banner={b} />
            </div>
          ))}
        </div>
      </div>
      <div className="hero-dots" aria-hidden="true">
        {banners.map((b, i) => (
          <i key={b.id} className={selected === i ? "on" : ""} />
        ))}
      </div>
      <button
        className="hero-prev"
        aria-label="Предыдущий баннер"
        onClick={() => api?.scrollPrev()}
      >
        <Icon name="left" />
      </button>
      <button
        className="hero-next"
        aria-label="Следующий баннер"
        onClick={() => api?.scrollNext()}
      >
        <Icon name="right" />
      </button>
    </section>
  );
}
