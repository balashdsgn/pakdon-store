"use client";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { IMaskInput } from "react-imask";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui";
import { leadSchema } from "@/lib/schemas/lead";
const schema = leadSchema.extend({
  comment: z.string().trim().max(1000, "Введите до 1000 символов"),
  consent: z.boolean().refine(Boolean, "Подтвердите согласие"),
  website: z.string().max(250),
});
type Lead = z.infer<typeof schema>;
export function LeadForm({
  kind = "lead",
  title,
}: {
  kind?: string;
  title: string;
}) {
  const [sent, setSent] = useState(false),
    [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Lead>({
    resolver: zodResolver(schema),
    mode: "onBlur",
    defaultValues: {
      name: "",
      phone: "",
      channel: "Звонок",
      comment: "",
      consent: false,
      website: "",
    },
  });
  const channel = useWatch({ control, name: "channel" });
  if (sent)
    return (
      <div className="stack">
        <h3>Спасибо за заявку!</h3>
        <p>Менеджер свяжется в течение 15 минут в рабочее время.</p>
        {kind === "wholesale" && (
          <a
            className="btn primary"
            href="/docs/wholesale-catalog.pdf"
            download
          >
            Скачать каталог PDF
          </a>
        )}
      </div>
    );
  return (
    <form
      className="stack"
      onSubmit={handleSubmit(async (data) => {
        setError("");
        try {
          const r = await fetch("/api/leads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...data,
              kind: kind === "lead" ? title : kind,
              comment: data.comment,
            }),
          });
          if (!r.ok) throw Error();
          setSent(true);
        } catch {
          setError(
            "Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз.",
          );
        }
      })}
      noValidate
    >
      <label className="field">
        <small>Имя</small>
        <input
          autoComplete="name"
          {...register("name")}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "lead-name-error" : undefined}
        />
      </label>
      {errors.name && (
        <p id="lead-name-error" className="err">
          {errors.name.message}
        </p>
      )}
      <label className="field">
        <small>Телефон</small>
        <Controller
          name="phone"
          control={control}
          render={({ field }) => (
            <IMaskInput
              mask="+{7} (000) 000-00-00"
              type="tel"
              autoComplete="tel"
              value={field.value}
              inputRef={field.ref}
              onBlur={field.onBlur}
              onAccept={(v) => field.onChange(v)}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? "lead-phone-error" : undefined}
            />
          )}
        />
      </label>
      {errors.phone && (
        <p id="lead-phone-error" className="err">
          {errors.phone.message}
        </p>
      )}
      <fieldset className="stack">
        <legend>Как удобнее связаться</legend>
        <div className="row">
          {(["WhatsApp", "Telegram", "Звонок"] as const).map((x) => (
            <button
              type="button"
              className={"chip " + (channel === x ? "selected" : "")}
              aria-pressed={channel === x}
              key={x}
              onClick={() => setValue("channel", x)}
            >
              {x}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <small>Комментарий, если нужен</small>
        <textarea maxLength={1000} rows={2} {...register("comment")} />
      </label>
      <label className="hp-field" aria-hidden="true">
        Сайт
        <input tabIndex={-1} autoComplete="off" {...register("website")} />
      </label>
      <label className="check-line">
        <input
          type="checkbox"
          {...register("consent")}
          aria-invalid={!!errors.consent}
          aria-describedby={errors.consent ? "lead-consent-error" : undefined}
        />
        <span>
          Я даю{" "}
          <Link href="/personal-data">
            согласие на обработку персональных данных
          </Link>
        </span>
      </label>
      {errors.consent && (
        <p id="lead-consent-error" className="err">
          {errors.consent.message}
        </p>
      )}
      {error && (
        <p role="alert" className="err">
          {error}
        </p>
      )}
      <Button type="submit" loading={isSubmitting}>
        Отправить заявку
      </Button>
    </form>
  );
}
