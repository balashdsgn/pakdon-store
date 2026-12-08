/**
 * Russian typography for text that comes from data (1C, CMS, JSON):
 * binds short words, thousands groups and units to the next word with a
 * non-breaking space, so a line never ends on «в», «до» or «10».
 *
 * Apply it only when rendering. Data itself (names sent with an order,
 * option values, addresses in form fields) stays as the backend gave it.
 */
const NB = " ";
const SHORT =
  "в|во|к|ко|с|со|и|а|о|об|обо|у|на|по|от|до|для|за|из|изо|не|ни|но|да|без|при|под|над|про|через|или|что|как|это|все|его|её|их|мы|вы|он|она|оно|они|я|же|ли|бы|то|ул\\.|г\\.|д\\.|пр\\.|№|т\\.\\s?е\\.|т\\.\\s?к\\.";
const UNITS =
  "₽|руб|%|шт|уп|кор|рул|см|мм|м|м²|км|кг|г|мкм|г/м²|дн|дней|дня|день|сут|слоя|слоёв|слой|лет|года|год|мин|сек|часа|часов|час|ч|отзывов|отзыва|отзыв|раз|тыс|млн|упаковок|упаковки|упаковка|штук|штуки|рулонов|рулона|рулон|заводов|завода|завод|мест|клиентов|позиций|товаров|рабочих|календарных|ФЗ";

export const typoRules: [RegExp, string][] = [
  [
    new RegExp(`(?<![\\p{L}\\d\\-])(${SHORT}) +(?=[\\p{L}\\d«"(№+−-])`, "giu"),
    `$1${NB}`,
  ],
  [/(\d) (?=\d{3}(?!\d))/gu, `$1${NB}`],
  [new RegExp(`([\\d}]) +(?=(?:${UNITS})(?![\\p{L}]))`, "gu"), `$1${NB}`],
  [/ +(—|–) /gu, `${NB}$1 `],
];

export function typo<T extends string | null | undefined>(text: T): T {
  if (!text) return text;
  let out: string = text;
  for (const [re, to] of typoRules) out = out.replace(re, to);
  return out as T;
}
