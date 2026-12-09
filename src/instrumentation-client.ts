let previousPath = window.location.pathname;

export function onRouterTransitionStart(href: string) {
  const nextPath = new URL(href, window.location.href).pathname;
  if (nextPath === previousPath) return;
  previousPath = nextPath;
  const loader = document.getElementById("brand-preloader");
  if (!loader) return;
  loader.dataset.phase = "route";
  // Restart the short sequence even on cached routes and history traversal.
  const animations = loader.getAnimations({ subtree: true });
  loader.toggleAttribute("data-playing", animations.length > 0);
  for (const animation of animations) {
    animation.currentTime = 0;
    animation.play();
  }
}

function finishRouteLoader(event: AnimationEvent) {
  if (
    event.animationName === "route-preloader" &&
    event.target instanceof HTMLElement &&
    event.target.id === "brand-preloader"
  )
    event.target.removeAttribute("data-playing");
}
document.addEventListener("animationend", finishRouteLoader);
document.addEventListener("animationcancel", finishRouteLoader);

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  previousPath = window.location.pathname;
  document
    .getElementById("brand-preloader")
    ?.getAnimations({ subtree: true })
    .forEach((animation) => animation.finish());
});
