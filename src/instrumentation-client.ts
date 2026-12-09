let previousPath = window.location.pathname;

export function onRouterTransitionStart(href: string) {
  const nextPath = new URL(href, window.location.href).pathname;
  if (nextPath === previousPath) return;
  previousPath = nextPath;
  const loader = document.getElementById("brand-preloader");
  if (!loader) return;
  loader.dataset.phase = "route";
  // Restart the short sequence even on cached routes and history traversal.
  for (const animation of loader.getAnimations({ subtree: true })) {
    animation.currentTime = 0;
    animation.play();
  }
}

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  previousPath = window.location.pathname;
  document
    .getElementById("brand-preloader")
    ?.getAnimations({ subtree: true })
    .forEach((animation) => animation.finish());
});
