"use client";
import { bannerPhotoSizes } from "@/lib/catalog/banner-photos";
import { blurFor } from "@/lib/image-preview";
import { bindShortWords } from "@/lib/format/typography";
import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import { useEffect, useMemo, useRef, useState } from "react";
import Autoplay from "embla-carousel-autoplay";
import { Dots } from "@/components/ui/Dots";
import useEmblaCarousel from "embla-carousel-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useDialog } from "@/components/ui/state";
import type { Banner } from "@/lib/api/site";
export function PromoBanner({
  banner,
  hero = false,
  priority = false,
  renderArt = true,
  warm = false,
}: {
  banner: Banner;
  hero?: boolean;
  priority?: boolean;
  renderArt?: boolean;
  warm?: boolean;
}) {
  const { open } = useDialog();
  const preview = blurFor(banner.image);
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
      {priority && preview && (
        <span
          aria-hidden="true"
          className="promo-art promo-art-preview promo-first-preview"
          style={{ backgroundImage: `url("${preview}")` }}
        />
      )}
      {renderArt ? (
        <Image
          className="promo-art"
          src={banner.image}
          alt=""
          width={500}
          height={400}
          sizes={bannerPhotoSizes(banner.id, hero)}
          loading={warm && !priority ? "eager" : undefined}
          fetchPriority={priority ? "high" : warm ? "low" : undefined}
          placeholder={priority ? "empty" : undefined}
          data-hero-priority={priority || undefined}
          preload={priority}
        />
      ) : preview ? (
        <span
          aria-hidden="true"
          className="promo-art promo-art-preview"
          style={{ backgroundImage: `url("${preview}")` }}
        />
      ) : null}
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
  const [visited, setVisited] = useState([0]);
  const [pageLoaded, setPageLoaded] = useState(false);
  useEffect(() => {
    const ready = () => setPageLoaded(true);
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready, { once: true });
    return () => window.removeEventListener("load", ready);
  }, []);
  const next = (selected + 1) % banners.length;
  useEffect(() => {
    if (!api) return;
    const sync = () => {
      const current = api.selectedScrollSnap();
      setSelected(current);
      setVisited((seen) =>
        seen.includes(current) ? seen : [...seen, current],
      );
    };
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
              <PromoBanner
                hero
                priority={i === 0}
                banner={b}
                renderArt={
                  visited.includes(i) ||
                  i === selected ||
                  (pageLoaded && i === next)
                }
                warm={i === selected || (pageLoaded && i === next)}
              />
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
