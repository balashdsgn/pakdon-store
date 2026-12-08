export function installObserver() {
  const targetSelectors = [
    ".site-head",
    ".mobile-tools",
    ".searchbox",
    ".side .nav-card",
    ".product-panel",
    ".variants",
    ".product-info",
    ".product-pricing",
    ".detail-specs",
    ".specs-expand",
    ".product-grid",
    ".ck-method-transition",
    ".ck-fixed-wrap",
    ".ck-summary",
    ".calc-result",
    ".menu-dialog",
    ".overlay",
    ".floating-dock",
    ".dock-chat",
    ".sheet",
    ".toast",
    ".ed-filterbar",
    ".reading-progress",
  ];
  let frames = [],
    shifts = [],
    frame = 0,
    active = false;
  const stamp = () => Math.round(performance.timeOrigin + performance.now());
  const round = (v) => Math.round(v * 10) / 10;
  const matches = (e) =>
    e?.id
      ? "#" + e.id
      : e?.className && typeof e.className === "string"
        ? e.className
        : (e?.tagName ?? "");
  function send() {
    if (!frames.length && !shifts.length) return;
    const packet = { frames, shifts };
    frames = [];
    shifts = [];
    void window.__auditReceive?.(packet);
  }
  function sample() {
    if (!active) return;
    const rects = {};
    for (const sel of targetSelectors) {
      const e = document.querySelector(sel);
      if (!e) continue;
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      rects[sel] = [round(r.x), round(r.y), round(r.width), round(r.height)];
    }
    frames.push({
      t: stamp(),
      scroll: [scrollX, scrollY],
      url: location.pathname,
      rects,
    });
    if (frames.length >= 39) send();
    frame = requestAnimationFrame(sample);
  }
  function on(s) {
    if (s === active) return;
    active = s;
    if (s) {
      frame = requestAnimationFrame(sample);
    } else {
      cancelAnimationFrame(frame);
      send();
    }
  }
  window.__auditMotion = {
    start() {
      sessionStorage.setItem("qa-motion", "1");
      on(true);
    },
    stop() {
      sessionStorage.removeItem("qa-motion");
      on(false);
      send();
    },
    supported: PerformanceObserver.supportedEntryTypes.includes("layout-shift"),
  };
  if (window.__auditMotion.supported) {
    const obs = new PerformanceObserver((entries) => {
      if (!active) return;
      for (const q of entries.getEntries()) {
        shifts.push({
          t: Math.round(performance.timeOrigin + q.startTime),
          value: q.value,
          recent: q.hadRecentInput,
          sources: (q.sources || []).map((s) => ({
            node: matches(s.node),
            from: [s.previousRect.x, s.previousRect.y],
            to: [s.currentRect.x, s.currentRect.y],
          })),
        });
      }
    });
    obs.observe({ type: "layout-shift", buffered: false });
    window.addEventListener("pagehide", () => {
      obs.disconnect();
      send();
    });
  }
  window.addEventListener("pagehide", send);
  if (sessionStorage.getItem("qa-motion") === "1") on(true);
}
export function summarize(packets) {
  const frames = packets.flatMap((p) => p.frames).sort((a, b) => a.t - b.t);
  const shifts = packets.flatMap((p) => p.shifts).sort((a, b) => a.t - b.t);
  let largest = 0,
    acc = 0,
    first = 0,
    last = 0;
  for (const s of shifts.filter((s) => !s.recent)) {
    if (!first || s.t - first >= 5000 || s.t - last >= 1000) {
      first = s.t;
      acc = 0;
    }
    acc += s.value;
    last = s.t;
    largest = Math.max(acc, largest);
  }
  const round = (n) => Number(n.toFixed(7));
  return {
    frameCount: frames.length,
    layoutShiftCount: shifts.length,
    raw: round(shifts.reduce((t, s) => t + s.value, 0)),
    cls: round(largest),
    shifts,
    frames,
  };
}
