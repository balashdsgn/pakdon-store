"use client";

import { useEffect, useRef, useState } from "react";

export interface TocItem {
  id: string;
  title: string;
}

export function ArticleToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const mobile = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const nodes = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    let frame = 0;
    function update() {
      const threshold = Math.min(window.innerHeight * 0.32, 220);
      const current =
        nodes
          .filter((node) => node.getBoundingClientRect().top <= threshold)
          .at(-1) ?? nodes[0];
      if (current) setActive(current.id);
      frame = 0;
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items]);

  const links = (
    <ol>
      {items.map((item) => (
        <li key={item.id}>
          <a
            href={"#" + item.id}
            aria-current={active === item.id ? "location" : undefined}
            onClick={() => {
              if (mobile.current) mobile.current.open = false;
              setActive(item.id);
            }}
          >
            {item.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <nav className="ed-toc ed-toc-desktop" aria-label="Содержание статьи">
        <h2>Содержание статьи</h2>
        {links}
      </nav>
      <details className="ed-toc ed-toc-mobile" ref={mobile}>
        <summary>Содержание</summary>
        <nav aria-label="Содержание статьи">{links}</nav>
      </details>
    </>
  );
}
