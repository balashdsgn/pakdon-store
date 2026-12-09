import { expect, test } from "@playwright/test";

test("секундная заставка при открытии, переходе в каталог и возврате", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    document.addEventListener("animationstart", (event) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.id === "brand-preloader"
      ) {
        event.target.setAttribute("data-last-animation", event.animationName);
        const rect = event.target.getBoundingClientRect();
        const coversScreen =
          rect.left === 0 &&
          rect.top === 0 &&
          rect.right >= document.documentElement.clientWidth &&
          rect.bottom >= document.documentElement.clientHeight &&
          Number(getComputedStyle(event.target).opacity) > 0.95;
        event.target.setAttribute("data-covers-screen", String(coversScreen));
      }
    });
    document.addEventListener("animationend", (event) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.id === "brand-preloader"
      ) {
        event.target.setAttribute(
          "data-finished",
          event.animationName + ":" + event.elapsedTime,
        );
      }
    });
  });
  await page.goto("/");
  const loader = page.locator("#brand-preloader");
  await expect(loader).toHaveAttribute("data-last-animation", "preloader-out");
  expect(
    await loader.evaluate((el) => getComputedStyle(el).animationDuration),
  ).toBe("1s");
  await expect(loader).toBeHidden();
  await expect(loader).toHaveAttribute("data-finished", "preloader-out:1");
  await expect(loader).toHaveAttribute("data-covers-screen", "true");
  await loader.evaluate((el) => el.removeAttribute("data-covers-screen"));
  const link = page.locator('a[href="/catalog/vpp-plenka"]:visible').first();
  await link.click();
  await expect(page).toHaveURL(/\/catalog\/vpp-plenka$/);
  await expect(loader).toHaveAttribute(
    "data-last-animation",
    "route-preloader",
  );
  expect(
    await loader.evaluate((el) => getComputedStyle(el).animationDuration),
  ).toBe("1s");
  expect(
    await loader.evaluate((el) => getComputedStyle(el).pointerEvents),
  ).toBe("none");
  await expect(loader).toBeHidden();
  await expect(loader).toHaveAttribute("data-finished", "route-preloader:1");
  await expect(loader).not.toHaveAttribute("data-playing", "");
  await expect(loader).toHaveAttribute("data-covers-screen", "true");
  await loader.evaluate((el) => {
    el.removeAttribute("data-last-animation");
    el.removeAttribute("data-finished");
    el.removeAttribute("data-covers-screen");
  });
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(loader).toHaveAttribute(
    "data-last-animation",
    "route-preloader",
  );
  await expect(loader).toBeHidden();
  await expect(loader).toHaveAttribute("data-finished", "route-preloader:1");
  await expect(loader).not.toHaveAttribute("data-playing", "");
  await expect(loader).toHaveAttribute("data-covers-screen", "true");
});

test("при сокращённом движении заставка скрыта и её изображение не загружается", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("preloader.webp")) requests.push(r.url());
  });
  await page.goto("/");
  const loader = page.locator("#brand-preloader");
  await expect(loader).toBeHidden();
  await page.locator('a[href="/catalog/vpp-plenka"]:visible').first().click();
  await expect(page).toHaveURL(/\/catalog\/vpp-plenka$/);
  await expect(loader).toBeHidden();
  expect(requests).toEqual([]);
});
