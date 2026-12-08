import { choose, swipe } from "../audit-iteration-01/runtime.mjs";
const visible = (l) => l.filter({ visible: true }).first();
const css = (p, s) => visible(p.locator(s));
const button = (p, name) => visible(p.getByRole("button", { name }));
const pause = (p, ms = 380) => p.waitForTimeout(ms);
async function center(p, target) {
  if (!(await target.count())) throw Error("Нет элемента для взаимодействия");
  await target.evaluate((el) =>
    el.scrollIntoView({
      block: "center",
      inline: "nearest",
      behavior: "instant",
    }),
  );
  await pause(p, 220);
}
async function toggle(p, label, choice) {
  const trigger = css(
    p,
    '.form-select[aria-label^="' +
      label +
      '"], button[aria-label^="' +
      label +
      '"]',
  );
  await trigger.click();
  const option = visible(
    p
      .getByRole("option", { name: choice })
      .or(p.getByRole("button", { name: choice, exact: true })),
  );
  await option.click();
  await pause(p, 240);
}
const currentCard = (p) => css(p, ".product-grid .product-card");
const dialog = (p) => visible(p.getByRole("dialog"));
const rail = (p) =>
  css(
    p,
    ".ed-examples .rail-window, .ed-examples .bleed-scroll, .ed-examples [data-edge-ok]",
  );
export async function setup(p, key, c, mobile) {
  const narrow = mobile;
  if (key === "navigation" && !narrow) return;
  if (key === "hero" || key === "about") return;
  if (key === "productPhoto" || key === "productSecond")
    return center(p, css(p, ".gallery"));
  if (key === "featured")
    return center(p, css(p, ".product-rail .product-card .btn.primary"));
  if (["cardCounter", "catalogReturn", "card"].includes(key))
    return center(p, currentCard(p));
  if (key === "productBar" && narrow) return;
  if (key === "cartBar" && narrow) return;
  if (["toast", "cart"].includes(key)) return center(p, css(p, ".ck-line"));
  if (key === "shipping")
    return center(
      p,
      p.getByRole("group", { name: "Способ получения", exact: true }),
    );
  if (key === "payment")
    return center(
      p,
      p.getByRole("group", { name: "Способы оплаты", exact: true }),
    );
  if (key === "checkbox") return center(p, visible(p.getByRole("checkbox")));
  if (key === "pickupMap" || key === "address")
    return center(
      p,
      p.getByRole("group", { name: "Способ получения", exact: true }),
    );
  if (key === "filtersApplied" || key === "filtersOpen" || key === "sortOpen")
    return center(p, css(p, ".filters-row"));
  if (key === "productDescription") return center(p, css(p, ".detail-specs"));
  if (key === "articleToc") return center(p, css(p, ".ed-prose"));
  if (
    key === "phones" ||
    key === "searchPanel" ||
    key === "header" ||
    key === "navigation"
  )
    return;
  if (key === "productFooter" || key === "checkoutFooter") {
    const f = p.getByRole("contentinfo");
    await f.evaluate((el) => {
      const sc = el.closest("[data-product-screen]");
      if (sc)
        sc.scrollTop += el.getBoundingClientRect().top - innerHeight * 0.47;
      else
        window.scrollBy({
          top: el.getBoundingClientRect().top - innerHeight * 0.47,
          behavior: "instant",
        });
    });
    await pause(p, 450);
    return;
  }
  if (key === "articleExamples" && (await rail(p).count()))
    return center(p, rail(p));
  if (c.anchor) {
    const anchor = css(p, c.anchor);
    if (await anchor.count()) return center(p, anchor);
  }
}
export async function action(p, key, c, mobile) {
  const d = {};
  const g = (p) => css(p, ".gallery");
  switch (key) {
    case "header":
      if (mobile) {
        await p.evaluate(() => scrollBy({ top: 30, behavior: "instant" }));
        await pause(p, 440);
        await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      } else
        await p.evaluate(() => scrollBy({ top: 140, behavior: "instant" }));
      break;
    case "navigation":
      if (mobile) {
        await button(p, /Открыть меню/).click();
        await dialog(p).waitFor();
      } else d.sidebar = await css(p, ".side .nav-card").boundingBox();
      break;
    case "searchPanel": {
      const trigger = visible(
        p.getByLabel("Поиск по магазину", { exact: true }),
      );
      await trigger.click();
      await p.locator("input:focus").fill("пакет");
      await p.getByRole("option").first().waitFor();
      d.options = await p.getByRole("option").count();
      if (!mobile) {
        await pause(p, 240);
        d.prices = await p
          .getByRole("listbox")
          .getByRole("option")
          .evaluateAll((rows) =>
            rows.flatMap((row) => {
              const title = row.querySelector(".suggest-title");
              const pack = row.querySelector("small:not(.price-unit)");
              const price = row.querySelector(".search-price");
              if (!title || !pack || !price) return [];
              const range = document.createRange();
              range.selectNodeContents(pack);
              const text = range.getBoundingClientRect();
              const rowRect = row.getBoundingClientRect();
              const priceRect = price.getBoundingClientRect();
              const pieces = [...price.children].map((element) =>
                element.getBoundingClientRect(),
              );
              return [
                {
                  title: title.textContent,
                  price: price.textContent,
                  discounted: Boolean(
                    price.querySelector("del,s,.old,.price-old"),
                  ),
                  priceRightGap:
                    rowRect.right -
                    parseFloat(getComputedStyle(row).paddingRight) -
                    priceRect.right,
                  packLeftGap: text.left - title.getBoundingClientRect().left,
                  packPriceBottomDifference:
                    priceRect.bottom - pack.getBoundingClientRect().bottom,
                  partsOverlap:
                    pieces.length === 0 ||
                    Math.min(...pieces.map((rect) => rect.bottom)) >
                      Math.max(...pieces.map((rect) => rect.top)),
                },
              ];
            }),
          );
      }
      break;
    }
    case "hero": {
      const next = button(p, /Следующий баннер/);
      if (await next.count()) await next.click();
      else if (mobile) await swipe(p, css(p, ".hero-window"), 0.67);
      break;
    }
    case "tiles": {
      const t = css(p, ".tile-window, .tile-wrap, .all-tiles");
      if (mobile) await swipe(p, t, 0.65);
      else await css(p, ".category-tile").hover();
      break;
    }
    case "featured": {
      const ctl = css(p, ".product-rail .product-card .btn.primary");
      const styles = () =>
        ctl.evaluate((el) => {
          const css = getComputedStyle(el);
          return {
            background: css.backgroundColor,
            image: css.backgroundImage,
            scale: css.scale,
            transform: css.transform,
          };
        });
      d.rest = await styles();
      if (mobile) {
        await ctl.tap();
      } else {
        await ctl.hover();
        await pause(p, 260);
        d.hover = await styles();
        await p.mouse.down();
        await pause(p, 180);
        d.pressed = await styles();
        await p.mouse.move(1, 1);
        await p.mouse.up();
      }
      break;
    }
    case "cardCounter": {
      const card = currentCard(p);
      await card
        .getByRole("button", { name: "В корзину", exact: true })
        .click();
      await card
        .getByRole("button", { name: /Увеличить количество/ })
        .waitFor();
      break;
    }
    case "catalogReturn": {
      const card = currentCard(p);
      d.initialY = await p.evaluate(() => scrollY);
      const link = card.locator("h3 a").first();
      await link.click();
      await p.waitForURL(/\/product\//);
      await pause(p, 490);
      d.listInDOM = await p.locator(".product-grid").count();
      d.productHeader = await css(p, ".site-head").count();
      const back = button(
        p,
        /Назад в каталог|Назад к списку|Вернуться назад|^Назад$/,
      );
      if (mobile && (await back.count())) await back.click();
      else await p.goBack();
      await p.waitForURL(/\/catalog\//);
      await pause(p, 410);
      d.returnY = await p.evaluate(() => scrollY);
      break;
    }
    case "footer":
      if (!mobile) await css(p, 'footer a[href="/privacy"]').hover();
      break;
    case "phones": {
      if (mobile) {
        await css(p, ".site-head .phone-trigger").click();
        await dialog(p).waitFor();
      } else {
        const hot = css(
          p,
          '.site-head .phone-trigger,button[aria-label*="завод"]:not([aria-hidden]),[data-phone-trigger]',
        );
        if (await hot.count()) {
          await hot.click();
          await dialog(p)
            .waitFor({ timeout: 1500 })
            .catch(() => {});
        } else {
          await center(p, css(p, ".side .nav-phones"));
          d.surface = "desktop sidebar phone links";
        }
      }
      break;
    }
    case "filtersApplied": {
      const option = visible(
        p.locator(".filters-row button").filter({ hasText: /Прозрачный/ }),
      );
      await option.click();
      await pause(p, 410);
      d.chips = await p.locator(".applied-filters").allInnerTexts();
      break;
    }
    case "filtersOpen":
      await button(p, /^Фильтры$/).click();
      await dialog(p).waitFor();
      break;
    case "sortOpen":
      await button(p, /Сортировка/).click();
      await pause(p, 320);
      break;
    case "calculatorVariants": {
      await toggle(p, "Цвет", /Белый/);
      break;
    }
    case "productPhoto":
      break;
    case "productSecond": {
      const thumb = visible(p.locator(".gallery .thumbs button:nth-child(2)"));
      if (await thumb.count()) await thumb.click();
      else await swipe(p, css(p, ".product-gallery-window"), 0.65);
      await pause(p, 350);
      d.selected = await g(p).locator("[aria-pressed=true]").allTextContents();
      break;
    }
    case "productDescription": {
      const toggle = button(p, /Показать полностью|Читать полностью/);
      await toggle.click();
      const expanded = button(p, /Свернуть/);
      await expanded.waitFor({ timeout: 2500 });
      break;
    }
    case "productCerts": {
      const t = css(p, ".certificates");
      d.before = await t.evaluate((e) => e.scrollLeft);
      if (mobile) await swipe(p, t, 0.55);
      else
        await t.evaluate((e) => e.scrollBy({ left: 140, behavior: "smooth" }));
      await pause(p, 220);
      d.after = await t.evaluate((e) => e.scrollLeft);
      break;
    }
    case "productBar": {
      const add = visible(
        p
          .locator(mobile ? ".product-bottom, .product-buy-bar" : ".buy-action")
          .getByRole("button", { name: /Добавить в корзину|В корзину/ }),
      );
      if (await add.count()) await add.click();
      else throw Error("Кнопка добавления на товаре не найдена");
      break;
    }
    case "productVariants": {
      const option = visible(
        p.locator(".variants button:not([disabled]):not([aria-pressed=true])"),
      );
      d.before = await p.locator(".variants").innerText();
      await option.click();
      break;
    }
    case "toast": {
      const row = css(p, ".ck-line");
      if (mobile) await swipe(p, row, 0.7);
      else {
        const remove = visible(row.getByRole("button", { name: /Удалить/ }));
        if (await remove.count()) await remove.click();
        else {
          const minus = row.getByRole("button", { name: /Уменьшить/ }).first();
          for (
            let i = 0;
            i < 5 && (await row.count()) && !(await css(p, ".toast").count());
            i++
          )
            await minus.click();
        }
      }
      await css(p, ".toast,[role=status]:has-text('удал')").waitFor({
        timeout: 2600,
      });
      break;
    }
    case "shipping":
      await choose(p, "Способ получения", "Доставка");
      break;
    case "payment":
      await choose(p, "Способы оплаты", "Счёт");
      break;
    case "checkbox": {
      const el = visible(p.getByRole("checkbox"));
      await el.click();
      d.checked = await el.getAttribute("aria-checked");
      break;
    }
    case "pickupMap":
      await choose(p, "Способ получения", "ПВЗ");
      await css(p, ".ck-map").waitFor();
      await center(p, css(p, ".ck-map"));
      break;
    case "address": {
      await choose(p, "Способ получения", "Доставка");
      const a = visible(p.getByLabel(/Адрес доставки/));
      await a.fill("Ростов");
      await pause(p, 300);
      d.options = await p.getByRole("option").count();
      break;
    }
    case "articleFilters": {
      const open = button(p, /Фильтр по категории товара|Фильтр.*категор/);
      await open.click();
      const choice = dialog(p)
        .getByRole("button", { name: /Пакеты ВПП/ })
        .first();
      await choice.click();
      break;
    }
    case "articleToc": {
      if (mobile) {
        const toc = button(p, /Открыть содержание|Содержание/);
        if (!(await toc.count()))
          await p.evaluate(() => scrollBy({ top: 470, behavior: "instant" }));
        await pause(p, 300);
        await toc.click();
        await dialog(p).waitFor();
      } else
        await css(p, ".ed-toc-desktop a, .ed-toc-desktop button")
          .first()
          .focus();
      break;
    }
    case "articleExamples": {
      const a = rail(p);
      if (await a.count()) {
        if (mobile) await swipe(p, a, 0.66);
        else
          await a.evaluate((el) =>
            el.scrollTo({ left: el.scrollWidth, behavior: "instant" }),
          );
      }
      break;
    }
  }
  return d;
}
export async function target(p, key, c, mobile) {
  if (key === "navigation")
    return mobile ? dialog(p) : css(p, ".side .nav-card");
  if (key === "searchPanel")
    return css(p, mobile ? ".search-screen" : ".suggest");
  if (key === "phones")
    return (await dialog(p).count()) ? dialog(p) : css(p, ".side .nav-phones");
  if (key === "filtersOpen") return dialog(p);
  if (key === "sortOpen")
    return css(
      p,
      "[role=dialog], .filter-pop, [role=menu], [data-radix-popper-content-wrapper]",
    );
  if (key === "productBar")
    return css(
      p,
      mobile ? ".product-bottom, .product-buy-bar" : ".detail-actions",
    );
  if (key === "cartBar")
    return css(
      p,
      mobile
        ? ".ck-bottom-bar"
        : ".ck-summary, .ck-cart, .ck-receipt, .ck-total, .ck-summary-panel",
    );
  if (key === "checkbox") return visible(p.getByRole("checkbox")).locator("..");
  if (key === "toast") return css(p, ".toast");
  if (key === "address")
    return css(
      p,
      "[role=listbox], .ck-method-panel:has(input[name=address]), .ck-method-panel",
    );
  if (key === "articleToc")
    return mobile ? dialog(p) : css(p, ".ed-toc-desktop");
  if (c.anchor) return css(p, c.anchor);
  return null;
}
