import { z } from "zod";
import { russianPhone } from "./checkout";

export const leadSchema = z.object({
  name: z.string().trim().min(2, "Введите имя").max(140),
  phone: russianPhone,
  channel: z.enum(["WhatsApp", "Telegram", "Звонок"]),
  consent: z.literal(true),
  kind: z.string().trim().max(150).optional(),
  comment: z.string().trim().max(1000).optional(),
  website: z.string().max(250).optional(),
});
export type LeadDto = z.infer<typeof leadSchema>;
