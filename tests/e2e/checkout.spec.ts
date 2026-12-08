import { test, expect, type Page } from '@playwright/test';
import products from '../../src/data/mock/products.json';
import type { Product } from '../../src/lib/api/types';

const bag = (products as Product[]).find((p) => p.categoryId === 'paket-vpp')!;
const variant = bag.variants.find((v) => v.available)!;
const fixture = {
  id: variant.id,
  productId: bag.id,
  variantId: variant.id,
  article: variant.article,
  name: variant.name,
  image: (variant.images[0] ?? bag.images[0])!.src,
  pricePerUnit: variant.pricePerUnit,
  packQty: variant.packQty,
  packs: 1,
  unit: bag.unit,
  externalId1C: null,
  variantExternalId1C: null,
  priceTiers: bag.priceTiers,
};
async function cart(page: Page) {
  await page.addInitScript((line) => {
    if (!sessionStorage.getItem('test-pad-checkout')) {
      localStorage.setItem(
        'pad-shop-cart-v1',
        JSON.stringify({ state: { lines: [line] }, version: 0 }),
      );
      sessionStorage.setItem('test-pad-checkout', '1');
    }
  }, fixture);
  await page.goto('/cart');
  await expect(
    page.getByRole('heading', { name: 'Состав заказа' }),
  ).toBeVisible();
}
async function contacts(page: Page) {
  await page
    .getByRole('textbox', { name: 'ФИО', exact: true })
    .fill('Покупатель Демо');
  const phone = page.getByRole('textbox', { name: 'Телефон', exact: true });
  await phone.click();
  await phone.pressSequentially('9991234567');
  await page
    .getByRole('textbox', { name: 'Почта', exact: true })
    .fill('demo@example.org');
}
async function pick(page: Page, group: string, option: string) {
  await page
    .getByRole('group', { name: group, exact: true })
    .locator('label')
    .filter({ hasText: option })
    .click();
}
const agree = (page: Page) =>
  page.getByRole('checkbox', { name: /Я даю/ }).check();
const submit = (page: Page) =>
  page.getByRole('button', { name: /Оформить заказ/ }).click();

test('количество, удаление и отмена', async ({ page }, info) => {
  await cart(page);
  await page.getByRole('button', { name: /Увеличить количество/ }).click();
  await expect(page.locator('.ck-step')).toContainText('2 уп.');
  if (info.project.name === 'mobile') {
    const front = page.locator('.ck-line-front');
    const bounds = await front.boundingBox();
    if (!bounds) throw new Error('Строка корзины скрыта');
    const cdp = await page.context().newCDPSession(page);
    const y = bounds.y + bounds.height / 2,
      x = bounds.x + bounds.width - 15;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x - 100, y }],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await cdp.detach();
    await page
      .getByRole('button', { name: 'Удалить ' + fixture.name, exact: true })
      .click();
  } else {
    await page.locator('.ck-line').first().hover();
    await page.getByRole('button', { name: /Удалить позицию/ }).click();
  }
  await expect(
    page.getByRole('heading', { name: 'В корзине пока пусто' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Отменить', exact: true }).click();
  await expect(page.locator('.ck-step')).toContainText('2 уп.');
});

test('промокод, согласие и самовывоз с наличными', async ({ page }) => {
  await cart(page);
  await expect(
    page.getByRole('textbox', { name: 'ИНН', exact: true }),
  ).toHaveCount(0);
  await pick(page, 'Способы оплаты', 'Наличными');
  await page.getByRole('button', { name: 'Промокод', exact: true }).click();
  const code = page.getByRole('textbox', { name: 'Введите промокод' });
  await code.fill('EXPIRED');
  await page.getByRole('button', { name: 'Применить промокод' }).click();
  await expect(page.getByText('Промокод не найден или истёк')).toBeVisible();
  await code.fill('PAK10');
  await page.getByRole('button', { name: 'Применить промокод' }).click();
  await expect(page.getByText(/Скидка 10% применена/)).toBeVisible();
  await contacts(page);
  await submit(page);
  await expect(
    page.getByText('Для оформления заказа нужно ваше согласие'),
  ).toBeVisible();
  await agree(page);
  await submit(page);
  await expect(page).toHaveURL(/\/order\/success\//);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    /ПАД-\d{4}-\d{6}/,
  );
  await page.reload();
  await expect(page.getByText(fixture.name)).toBeVisible();
});

test('ПВЗ и СБП', async ({ page }) => {
  await cart(page);
  await pick(page, 'Способы оплаты', 'Наличными');
  await pick(page, 'Способ получения', 'ПВЗ');
  await expect(
    page.getByRole('radio', { name: 'По карте', exact: true }),
  ).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Наличными' })).toHaveCount(0);
  await page.getByRole('button', { name: /Служба доставки/ }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'СДЭК', exact: true })
    .click();
  await page
    .getByRole('button', { name: /Адрес пункта выдачи заказов/ })
    .click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('searchbox').fill('нет такого адреса');
  await expect(dialog.getByText(/Пункты выдачи не найдены/)).toBeVisible();
  await dialog.getByRole('searchbox').fill('');
  await dialog.locator('.ck-location').first().click();
  await expect(dialog).toHaveCount(0);
  await pick(page, 'Способы оплаты', 'СБП');
  await contacts(page);
  await agree(page);
  await submit(page);
  await expect(
    page.getByRole('heading', { name: 'Оплата через СБП' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Перейти к заказу' }).click();
  await expect(page).toHaveURL(/\/order\/success\//);
});

test('доставка и счёт с автозаполнением', async ({ page }) => {
  await cart(page);
  await pick(page, 'Способ получения', 'Доставка');
  await page
    .getByRole('combobox', { name: 'Адрес доставки' })
    .fill('Ростов-на-Дону, ул. Большая Садовая, 46');
  await pick(page, 'Способы оплаты', 'Счёт');
  await page
    .getByRole('textbox', { name: 'ИНН', exact: true })
    .fill('6122017154');
  await expect(
    page.getByRole('textbox', { name: 'Название организации или ИП' }),
  ).toHaveValue('ООО «ПолиАэрПак-Дон»');
  await expect(page.getByRole('textbox', { name: 'КПП' })).toHaveValue(
    '612201001',
  );
  await contacts(page);
  await agree(page);
  await submit(page);
  await expect(page).toHaveURL(/\/order\/success\//);
  await expect(page.getByText(/Счёт отправим на почту/)).toBeVisible();
});

test('сбой отправки сохраняет форму и ключ заказа', async ({ page }) => {
  await cart(page);
  await pick(page, 'Способы оплаты', 'Наличными');
  await contacts(page);
  await agree(page);
  let first = '';
  await page.route(
    '**/api/orders',
    async (route) => {
      first = (route.request().postDataJSON() as { idempotencyKey: string })
        .idempotencyKey;
      await route.abort('failed');
    },
    { times: 1 },
  );
  await submit(page);
  await expect(
    page.getByRole('textbox', { name: 'ФИО', exact: true }),
  ).toHaveValue('Покупатель Демо');
  await expect(
    page
      .getByRole('alert')
      .filter({ hasText: /Не удалось оформить заказ/ })
      .first(),
  ).toBeVisible();
  const retry = page.waitForRequest(
    (req) => req.url().endsWith('/api/orders') && req.method() === 'POST',
  );
  await submit(page);
  expect((await retry).postDataJSON().idempotencyKey).toBe(first);
  await expect(page).toHaveURL(/\/order\/success\//);
});
