"use client";
import Link from "@/components/ui/StoreLink";
import { useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field, TextareaField } from "@/components/ui/Field";
import { PhoneField } from "@/components/ui/PhoneField";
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
  onSent,
}: {
  kind?: string;
  title: string;
  onSent?: () => void;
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
        <h3>Спасибо за заявку!</h3>
        <p>Менеджер свяжется в течение 15 минут в рабочее время.</p>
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
      className="stack lead-form"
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
          onSent?.();
        } catch {
          setError(
            "Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз.",
          );
        }
      })}
      noValidate
    >
      <Field
        label="Имя"
        autoComplete="name"
        {...register("name")}
        error={errors.name?.message}
      />
      <Controller
        name="phone"
        control={control}
        render={({ field }) => (
          <PhoneField
            label="Телефон"
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={field.value}
            onValueChange={field.onChange}
            error={errors.phone?.message}
          />
        )}
      />
      <fieldset className="stack">
        <legend>Как удобнее связаться</legend>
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
      <TextareaField
        label="Комментарий, если нужен"
        rows={2}
        maxLength={1000}
        {...register("comment")}
        error={errors.comment?.message}
      />
      <label className="hp-field" aria-hidden="true">
        Сайт
        <input tabIndex={-1} autoComplete="off" {...register("website")} />
      </label>
      <Controller
        name="consent"
        control={control}
        render={({ field }) => (
          <Checkbox
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            checked={field.value}
            onCheckedChange={field.onChange}
            error={errors.consent?.message}
            label={
              <>
                Я даю{" "}
                <Link href="/personal-data">
                  согласие на обработку персональных данных
                </Link>
              </>
            }
          />
        )}
      />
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
