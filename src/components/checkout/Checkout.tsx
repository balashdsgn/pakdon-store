"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { EmptyCart, LoadingCart } from "./CartPreview";
import {
  FormProvider,
  useForm,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BottomBar } from "@/components/ui/BottomBar";
import { useDialog } from "@/components/ui/state";
import { useCart, useCartReady, type CartLine } from "@/store/cart";
import type { Factory, PickupPoint, ProductListItem } from "@/lib/api/types";
import { money, plural } from "@/lib/money";
import {
  orderSchema,
  checkoutFormSchema,
  defaults,
  personalDataVersion,
  type CheckoutValues,
  type CreateOrderDto,
  type CreateOrderResult,
} from "@/lib/schemas/checkout";
import {
  cartTotals,
  linePrices,
  promoResult,
  type PromoResult,
} from "@/lib/checkout/pricing";
import {
  sessionRead,
  sessionWrite,
  sessionRemove,
  readPendingPayment,
  type PendingPayment,
} from "@/lib/checkout/draft";
import { customProductName } from "@/lib/checkout/item-name";
import type { OrderReceipt } from "@/lib/checkout/order-memory";
import DeliveryFields from "./DeliveryFields";
import { useKeyboard } from "./useKeyboard";
import CartSummary from "./CartSummary";
import PaymentFields from "./PaymentFields";
import PromoCode from "./PromoCode";

interface Attempt {
  id: string;
  when: string;
  signature?: string;
}
function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 15) | 64;
  bytes[8] = ((bytes[8] ?? 0) & 63) | 128;
  return [...bytes]
    .map(
      (b, i) =>
        ([4, 6, 8, 10].includes(i) ? "-" : "") +
        b.toString(16).padStart(2, "0"),
    )
    .join("");
}
function newAttempt(): Attempt {
  return { id: uuid(), when: "" };
}
function orderPayment(v: CheckoutValues): CreateOrderDto["payment"] {
  if (v.paymentMethod === "invoice")
    return {
      method: "invoice",
      company: {
        inn: v.inn,
        kpp: v.inn.length === 10 && v.kpp ? v.kpp : undefined,
        name: v.companyName,
        legalAddress: v.legalAddress || undefined,
      },
    };
  if (v.paymentMethod === "card")
    return {
      method: "card",
      payOnPickup: v.deliveryMethod !== "pickup_point" && v.payOnPickup,
    };
  return { method: v.paymentMethod };
}
function orderDelivery(
  v: CheckoutValues,
  point?: PickupPoint,
): CreateOrderDto["delivery"] {
  if (v.deliveryMethod === "courier")
    return {
      method: "courier",
      address: {
        address: v.address,
        apartment: v.apartment || undefined,
        driverComment: v.driverComment || undefined,
      },
    };
  if (v.deliveryMethod === "factory_pickup")
    return { method: "factory_pickup", factoryId: v.factoryId };
  if (!point) throw new Error("Выберите пункт выдачи");
  return {
    method: "pickup_point",
    carrier: point.carrier,
    pointId: point.id,
    address: point.address,
  };
}
function orderItems(lines: CartLine[]): CreateOrderDto["items"] {
  return lines.map((line) => ({
    productId: line.productId,
    variantId: line.variantId,
    externalId1C: line.externalId1C ?? null,
    variantExternalId1C: line.variantExternalId1C ?? null,
    article: line.article,
    packs: line.packs,
    unitsQty: line.packQty * line.packs,
    pricePerUnit: linePrices(line).unitPrice,
    custom: line.custom,
  }));
}
function clearPurchased(purchased: CartLine[]) {
  const state = useCart.getState();
  if (
    purchased.length === state.lines.length &&
    purchased.every((old) =>
      state.lines.some((l) => l.id === old.id && l.packs === old.packs),
    )
  ) {
    state.clear();
    return;
  }
  for (const old of purchased) {
    const current = state.lines.find((l) => l.id === old.id);
    if (current)
      state.setQuantity(old.id, Math.max(0, current.packs - old.packs));
  }
}
export default function Checkout({
  factories,
  points,
  popular,
}: {
  factories: Factory[];
  points: PickupPoint[];
  popular: ProductListItem[];
}) {
  const router = useRouter(),
    { toast } = useDialog(),
    lines = useCart((s) => s.lines);
  const cartReady = useCartReady();
  const keyboard = useKeyboard();
  const [placed, setPlaced] = useState(false);
  const [exitingCart, setExitingCart] = useState(false);
  const [hydrated, setHydrated] = useState(false),
    [offer, setOffer] = useState<PromoResult | null>(null),
    [busy, setBusy] = useState(false),
    [serverError, setServerError] = useState("");
  const [payment, setPayment] = useState<PendingPayment | null>(null);
  const lock = useRef(false),
    attempt = useRef<Attempt | null>(null),
    done = useRef(false);
  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: defaults,
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldFocusError: false,
  });
  const all = useWatch({ control: form.control });
  const method = all.deliveryMethod ?? defaults.deliveryMethod,
    point = points.find((p) => p.id === all.pointId);
  const totals = cartTotals(lines, method, offer, {
    freePoint: point?.freeDelivery,
    address: all.address,
  });
  const reset = form.reset;
  useEffect(() => {
    if (!cartReady) return;
    try {
      const pending = readPendingPayment();
      if (pending && !useCart.getState().lines.length) {
        done.current = true;
        setPlaced(true);
        setPayment(pending);
        return;
      }
      if (pending) sessionRemove("pending-payment");
      const data = sessionRead<Partial<CheckoutValues>>("checkout-draft");
      if (data && typeof data === "object") {
        const safe = { ...defaults };
        for (const key of Object.keys(defaults) as (keyof CheckoutValues)[]) {
          if (typeof data[key] === typeof defaults[key])
            Object.assign(safe, { [key]: data[key] });
        }
        reset(safe);
      }
      const code = sessionRead<string>("checkout-promo");
      if (typeof code === "string") {
        const value = promoResult(code);
        if (value.valid) setOffer(value);
      }
      const savedAttempt = sessionRead<Attempt>("checkout-attempt");
      attempt.current =
        savedAttempt &&
        typeof savedAttempt.id === "string" &&
        /^[a-f0-9-]{36}$/i.test(savedAttempt.id)
          ? savedAttempt
          : newAttempt();
    } finally {
      setHydrated(true);
    }
  }, [reset, cartReady]);
  useEffect(() => {
    if (hydrated && !done.current) sessionWrite("checkout-draft", all);
  }, [all, hydrated]);
  useEffect(() => {
    if (payment?.method !== "card") return;
    const t = setTimeout(
      () => router.replace("/order/success/" + encodeURIComponent(payment.id)),
      1200,
    );
    return () => clearTimeout(t);
  }, [payment, router]);
  function updatePromo(v: PromoResult | null) {
    setOffer(v);
    if (v) sessionWrite("checkout-promo", v.code);
    else sessionRemove("checkout-promo");
  }
  function invalid(fields: FieldErrors<CheckoutValues>) {
    const key = Object.keys(fields)[0] as keyof CheckoutValues | undefined;
    function scrollToFirstError() {
      requestAnimationFrame(() => {
        const first = document
          .getElementById("ck-order")
          ?.querySelector<HTMLElement>(
            '[aria-invalid="true"],button[data-invalid="true"]',
          );
        const target =
          first ??
          (key
            ? (document.getElementById("ck-" + key) ??
              document.querySelector<HTMLElement>('[name="' + key + '"]'))
            : null);
        if (!target) return;
        // Position the viewport after error messages have changed the layout.
        // On iOS a keyboard or sticky-bar resize can interrupt a native smooth scroll.
        requestAnimationFrame(() => {
          const reduced = matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
          const center = (behavior: ScrollBehavior) =>
            target.scrollIntoView({ block: "center", behavior });
          center(reduced ? "instant" : "smooth");
          if (reduced) return;
          const interaction = new AbortController();
          const cancel = () => interaction.abort();
          for (const type of ["pointerdown", "wheel", "keydown"])
            window.addEventListener(type, cancel, {
              once: true,
              passive: true,
              signal: interaction.signal,
            });
          window.setTimeout(() => {
            const interruptedByUser = interaction.signal.aborted;
            cancel();
            if (interruptedByUser || !target.isConnected) return;
            const bounds = target.getBoundingClientRect();
            if (bounds.bottom <= 0 || bounds.top >= window.innerHeight)
              center("instant");
          }, 900);
        });
      });
    }
    const count = Object.keys(fields).length;
    toast(
      "Заполните " + count + " " + plural(count, ["поле", "поля", "полей"]),
      {
        tone: "danger",
        action: { label: "Показать", onClick: scrollToFirstError },
      },
    );
    scrollToFirstError();
  }
  async function submit(v: CheckoutValues) {
    if (lock.current || done.current || !lines.length) return;
    lock.current = true;
    setBusy(true);
    setServerError("");
    try {
      const partial = {
        items: orderItems(lines),
        delivery: orderDelivery(v, point),
        customer: {
          fullName: v.fullName,
          phone: "+7" + v.phone.replace(/\D/g, "").slice(-10),
          email: v.email,
        },
        payment: orderPayment(v),
        promoCode: offer?.code,
        clientTotals: totals,
      };
      const signature = JSON.stringify(partial);
      if (
        !attempt.current ||
        (attempt.current.signature && attempt.current.signature !== signature)
      )
        attempt.current = newAttempt();
      if (!attempt.current.signature)
        attempt.current.when = new Date().toISOString();
      attempt.current.signature = signature;
      sessionWrite("checkout-attempt", attempt.current);
      const full = orderSchema.parse({
        ...partial,
        idempotencyKey: attempt.current.id,
        consents: {
          personalData: true,
          personalDataVersion,
          acceptedAt: attempt.current.when,
        },
      });
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(full),
      });
      const result = (await res.json()) as CreateOrderResult & {
        error?: string;
      };
      if (!res.ok || !result.orderId)
        throw new Error(
          result.error || "Не удалось оформить заказ. Попробуйте ещё раз.",
        );
      const receipt: OrderReceipt = {
        id: result.orderId,
        number: result.orderNumber,
        payment: v.paymentMethod,
        total: totals.total,
        lines: lines.map((l) => ({
          name: l.custom ? customProductName(l.custom) : l.name,
          units: l.packQty * l.packs,
          amount: linePrices(l).total,
        })),
      };
      sessionWrite("receipt-" + result.orderId, receipt);
      done.current = true;
      setPlaced(true);
      sessionRemove("checkout-attempt");
      sessionRemove("checkout-draft");
      sessionRemove("checkout-promo");
      sessionRemove("checkout-promo-input");
      if (
        result.status === "awaiting_payment" &&
        (v.paymentMethod === "sbp" || v.paymentMethod === "card")
      ) {
        const nextPayment: PendingPayment = {
          method: v.paymentMethod,
          id: result.orderId,
        };
        sessionWrite("pending-payment", nextPayment);
        setPayment(nextPayment);
      } else
        router.replace("/order/success/" + encodeURIComponent(result.orderId));
      clearPurchased(lines);
    } catch (error) {
      const message =
        error instanceof Error &&
        !["TypeError", "SyntaxError", "AbortError", "ZodError"].includes(
          error.name,
        )
          ? error.message
          : "Не удалось оформить заказ. Проверьте соединение и попробуйте ещё раз.";
      setServerError(message);
      toast(message, {
        tone: "danger",
        action: {
          label: "Повторить",
          onClick: () =>
            document
              .querySelector<HTMLFormElement>("#ck-order")
              ?.requestSubmit(),
        },
      });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (!hydrated) return <LoadingCart />;
  if (payment) {
    const complete = () =>
      router.replace("/order/success/" + encodeURIComponent(payment.id));
    return (
      <section className="ck-panel ck-receipt">
        <h1>
          {payment.method === "card" ? "Переход к оплате…" : "Оплата через СБП"}
        </h1>
        <p>
          {payment.method === "sbp"
            ? "Демонстрационный QR-код для просмотра сценария оплаты."
            : "Заказ создан. Открываем подтверждение заказа."}
        </p>
        {payment.method === "sbp" && (
          <Image
            src="/images/checkout/sbp-demo.svg"
            alt="Демонстрационный QR-код без платёжной ссылки"
            width={222}
            height={222}
          />
        )}
        {payment.method === "sbp" && (
          <button
            type="button"
            className="ck-bank ck-button"
            onClick={complete}
          >
            Открыть приложение банка
          </button>
        )}
        <button className="ck-button soft" type="button" onClick={complete}>
          Перейти к заказу
        </button>
      </section>
    );
  }
  if (!lines.length && !exitingCart) {
    if (placed) return <LoadingCart />;
    return (
      <>
        <EmptyCart popular={popular} />
      </>
    );
  }
  return (
    <FormProvider {...form}>
      <h1 className="ck-sr">Корзина и оформление заказа</h1>
      <form
        id="ck-order"
        noValidate
        onSubmit={(event) => void form.handleSubmit(submit, invalid)(event)}
        className="ck-grid"
      >
        <div className="ck-main">
          <DeliveryFields
            factories={factories}
            points={points}
            shippingCost={totals.delivery}
          />
          <PaymentFields />
          <PromoCode
            value={offer}
            subtotal={totals.subtotal}
            onChange={updatePromo}
          />
          <div className="ck-mobile-legal">
            {serverError && (
              <p className="ck-error" role="alert">
                {serverError}
              </p>
            )}
            <small>
              Нажимая «Оформить заказ», вы принимаете условия{" "}
              <a href="/offer" target="_blank" rel="noopener noreferrer">
                публичной оферты
              </a>
              .
            </small>
          </div>
        </div>
        <CartSummary
          lines={lines}
          totals={totals}
          method={method}
          offer={offer}
          busy={busy}
          error={serverError}
          onRemovingLast={() => setExitingCart(true)}
          onExitComplete={() => setExitingCart(false)}
        />
        <div className="ck-fixed-wrap" data-keyboard={keyboard}>
          <BottomBar className="ck-bottom-bar">
            <button
              type="submit"
              form="ck-order"
              className="ck-fixed-submit"
              disabled={busy}
            >
              <span>{busy ? "Оформляем заказ…" : "Оформить заказ"}</span>
              <strong key={totals.total} className="ck-money-change">
                {money(totals.total, 0)}
              </strong>
            </button>
          </BottomBar>
        </div>
      </form>
    </FormProvider>
  );
}
