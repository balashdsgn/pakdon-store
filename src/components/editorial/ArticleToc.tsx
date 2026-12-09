"use client";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { Overlay } from "@/components/ui/Overlay";
export interface TocItem {
  id: string;
  title: string;
}
export function ArticleToc({
  items,
  minutes = 5,
}: {
  items: TocItem[];
  minutes?: number;
}) {
  const [active, setActive] = useState(items[0]?.id ?? ""),
    [progress, setProgress] = useState(0),
    [pastHero, setPastHero] = useState(false),
    [sheet, setSheet] = useState(false),
    [topVisible, setTopVisible] = useState(false);
  const locked = useRef(false),
    lastTarget = useRef(""),
    release = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const root = document.documentElement,
      article = document.querySelector<HTMLElement>(".ed-story-grid"),
      nodes = items
        .map((x) => document.getElementById(x.id))
        .filter((el): el is HTMLElement => !!el),
      cover = article?.querySelector("header");
    if (!article || !nodes.length) return;
    let frame = 0,
      observer: IntersectionObserver | undefined;
    const head = () =>
      Math.max(
        0,
        document.querySelector(".site-head")?.getBoundingClientRect().bottom ??
          0,
      );
    const readingLine = () =>
      head() +
      (document.querySelector<HTMLElement>(".reading-strip")?.offsetHeight ??
        0) +
      16;
    function compute() {
      frame = 0;
      if (!article) return;
      const rect = article.getBoundingClientRect(),
        atEnd = window.scrollY + innerHeight >= root.scrollHeight - 2;
      setProgress(
        atEnd
          ? 100
          : Math.max(
              0,
              Math.min(
                100,
                Math.round(
                  ((innerHeight * 0.35 - rect.top) /
                    Math.max(1, rect.height - innerHeight * 0.65)) *
                    100,
                ),
              ),
            ),
      );
      setPastHero((cover?.getBoundingClientRect().bottom ?? 0) <= head());
      setTopVisible(scrollY > innerHeight);
      if (!locked.current) {
        const node = atEnd
          ? nodes.at(-1)
          : (nodes
              .filter((n) => n.getBoundingClientRect().top <= readingLine())
              .at(-1) ?? nodes[0]);
        if (node) setActive(node.id);
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(compute);
    }
    function unlock() {
      if (release.current) clearTimeout(release.current);
      locked.current = false;
    }
    function observe() {
      observer?.disconnect();
      const top = Math.round(readingLine());
      observer = new IntersectionObserver(schedule, {
        rootMargin: `-${top}px 0px -${Math.max(0, innerHeight - top - 4)}px 0px`,
      });
      for (const node of nodes) observer.observe(node);
      schedule();
    }
    function scroll() {
      if (locked.current) {
        if (release.current) clearTimeout(release.current);
        release.current = setTimeout(unlock, 700);
      }
      schedule();
    }
    const manual = () => {
      lastTarget.current = "";
      unlock();
      schedule();
    };
    observe();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("scrollend", unlock);
    window.addEventListener("resize", observe);
    window.addEventListener("wheel", manual, { passive: true });
    window.addEventListener("touchstart", manual, { passive: true });
    const ro = new ResizeObserver(observe);
    const h = document.querySelector(".site-head");
    if (h) ro.observe(h);
    return () => {
      ro.disconnect();
      observer?.disconnect();
      cancelAnimationFrame(frame);
      unlock();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("scrollend", unlock);
      window.removeEventListener("resize", observe);
      window.removeEventListener("wheel", manual);
      window.removeEventListener("touchstart", manual);
    };
  }, [items]);
  function jump(e: MouseEvent, id: string) {
    e.preventDefault();
    const node = document.getElementById(id);
    if (!node) return;
    locked.current = true;
    lastTarget.current = id;
    setActive(id);
    setSheet(false);
    history.replaceState(history.state, "", "#" + encodeURIComponent(id));
    requestAnimationFrame(() => {
      const offset =
        Math.max(
          0,
          document.querySelector(".site-head")?.getBoundingClientRect()
            .bottom ?? 0,
        ) +
        (document.querySelector<HTMLElement>(".reading-strip")?.offsetHeight ??
          0) +
        12;
      window.scrollTo({
        top: window.scrollY + node.getBoundingClientRect().top - offset,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
  }
  const index = items.findIndex((i) => i.id === active),
    section = items[index],
    remaining = Math.ceil(minutes * (1 - progress / 100));
  function list(expanded = false) {
    return (
      <ol
        className="reading-list"
        style={{ "--reading": progress / 100 } as React.CSSProperties}
      >
        {items.map((item, i) => (
          <li data-read={i < index} key={item.id}>
            <a
              href={"#" + item.id}
              aria-current={active === item.id ? "location" : undefined}
              onClick={(e) => jump(e, item.id)}
            >
              {expanded && (
                <span className="section-no">
                  {i < index ? <Icon name="check" size={16} /> : i + 1}
                </span>
              )}
              {item.title}
              {expanded && (
                <small>
                  Около {Math.max(1, Math.round(minutes / items.length))} мин
                </small>
              )}
            </a>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <>
      <div className="reading-progress" aria-hidden="true">
        <i style={{ transform: "scaleX(" + progress / 100 + ")" }} />
      </div>
      <nav className="ed-toc ed-toc-desktop" aria-label="Содержание статьи">
        <h2>Содержание статьи</h2>
        <p>
          {minutes} мин чтения · осталось {remaining} мин
        </p>
        {list()}
        <div className="toc-bottom">
          <span>Прочитано {progress}%</span>
          {topVisible && (
            <button
              type="button"
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                })
              }
            >
              Наверх ↑
            </button>
          )}
        </div>
      </nav>
      <nav className="ed-toc ed-toc-mobile" aria-label="Содержание статьи">
        <h2>Содержание</h2>
        <p>
          {minutes} мин чтения · прочитано {progress}%
        </p>
        {list(true)}
      </nav>
      {pastHero && (
        <button
          type="button"
          className="reading-strip"
          aria-label="Открыть содержание"
          onClick={() => setSheet(true)}
        >
          <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
            <circle
              cx="16"
              cy="16"
              r="13"
              fill="none"
              stroke="var(--color-line-light)"
              strokeWidth="2"
            />
            <circle
              cx="16"
              cy="16"
              r="13"
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="2"
              pathLength="100"
              strokeDasharray={progress + " 100"}
              transform="rotate(-90 16 16)"
            />
          </svg>
          <small>{progress}%</small>
          <span key={active}>{section?.title}</span>
          <Icon name="menu" size={20} />
        </button>
      )}
      <Overlay open={sheet} onClose={() => setSheet(false)} title="Содержание">
        <nav className="ed-toc" aria-label="Разделы статьи">
          {list(true)}
        </nav>
      </Overlay>
    </>
  );
}
