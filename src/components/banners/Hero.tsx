"use client";
import { bindShortWords } from "@/lib/format/typography";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import Autoplay from "embla-carousel-autoplay";
import { Dots } from "@/components/ui/Dots";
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
  const [copyLabel, setCopyLabel] = useState("");
  const reset = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (reset.current) clearTimeout(reset.current);
    },
    [],
  );
  async function copyPromo(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopyLabel("Скопировано");
    } catch {
      setCopyLabel(code);
    }
    if (reset.current) clearTimeout(reset.current);
    reset.current = setTimeout(() => setCopyLabel(""), 1500);
  }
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
        {banner.description && <p>{bindShortWords(banner.description)}</p>}
      </div>
      <Button
        size="m"
        onClick={() =>
          banner.promoCode
            ? void copyPromo(banner.promoCode)
            : open(
                banner.target,
                banner.id === "finance"
                  ? "Отсрочка 0% до 30 дней"
                  : banner.id === "delivery"
                    ? "Условия доставки"
                    : banner.title,
              )
        }
      >
        {copyLabel || banner.action}
      </Button>
    </div>
  );
}
export function Hero({ banners }: { banners: Banner[] }) {
  const autoplay = useMemo(
    () =>
      Autoplay({
        delay: 6000,
        playOnInit: false,
        stopOnInteraction: false,
        stopOnFocusIn: false,
      }),
    [],
  );
  const resume = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [ref, api] = useEmblaCarousel(
    {
      loop: true,
      align: "center",
      duration: 30,
    },
    [autoplay],
  );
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
    if (!api) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (reduced.matches || document.hidden) autoplay.stop();
      else if (!resume.current) autoplay.play();
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      if (resume.current) clearTimeout(resume.current);
      resume.current = null;
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, [api, autoplay]);
  function pause() {
    if (!api) return;
    autoplay.stop();
    if (resume.current) clearTimeout(resume.current);
    resume.current = setTimeout(() => {
      resume.current = null;
      if (
        !document.hidden &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        autoplay.play();
    }, 10000);
  }
  useEffect(() => {
    if (!api) return;
    // Embla's plugin resumes at pointerUp when stopOnInteraction is false.
    // Stop it after that handler so the user's ten-second pause wins.
    const released = () =>
      queueMicrotask(() => {
        if (resume.current) autoplay.stop();
      });
    api.on("pointerUp", released);
    return () => {
      api.off("pointerUp", released);
    };
  }, [api, autoplay]);
  return (
    <section
      className="hero-carousel"
      aria-label="Предложения завода"
      aria-roledescription="карусель"
      onPointerDownCapture={pause}
      onPointerUpCapture={pause}
      onKeyDownCapture={pause}
      onClickCapture={pause}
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
      <Dots
        disabled={!api}
        count={banners.length}
        active={selected}
        label="Баннер"
        className="hero-dots"
        onSelect={(index) => api?.scrollTo(index)}
      />
      <button
        className="hero-prev"
        aria-label="Предыдущий баннер"
        onClick={() => api?.scrollPrev()}
      >
        <Icon name="chevron" />
      </button>
      <button
        className="hero-next"
        aria-label="Следующий баннер"
        onClick={() => api?.scrollNext()}
      >
        <Icon name="chevron" />
      </button>
    </section>
  );
}
