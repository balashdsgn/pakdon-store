import contacts from "@/data/mock/contacts.json";
import { validInn } from "../schemas/checkout";

export interface CompanyDetails {
  inn: string;
  name: string;
  kpp?: string;
  legalAddress?: string;
}

const companies = [
  "Южная упаковка",
  "Регион Снаб",
  "Промкомплект",
  "Торговый дом Юг",
  "Формат",
  "Партнёр Сервис",
];
const people = [
  "Белов А. В.",
  "Фомина Е. О.",
  "Захаров М. С.",
  "Орлова Н. А.",
  "Петров В. Н.",
];
const streets = ["ул. Складская", "ул. Промышленная", "ул. Производственная"];

export function demoCompany(inn: string): CompanyDetails | null {
  if (!validInn(inn)) return null;
  if (inn === contacts.company.inn) {
    const { name, kpp, legalAddress } = contacts.company;
    return { inn, name, kpp, legalAddress };
  }
  const seed = [...inn].reduce((n, digit) => (n * 31 + Number(digit)) >>> 0, 0);
  const city = seed % 2 ? "Ростов-на-Дону" : "Краснодар";
  const legalAddress =
    "г. " +
    city +
    ", " +
    streets[seed % streets.length] +
    ", д. " +
    ((seed % 48) + 1);
  if (inn === "7707083893")
    return {
      inn,
      name: "ПАО Сбербанк",
      kpp: "773601001",
      legalAddress: "г. Москва, ул. Вавилова, д. 19",
    };
  if (inn.length === 12)
    return {
      inn,
      name:
        inn === "500100732259"
          ? "ИП Иванов И. И."
          : "ИП " + people[seed % people.length],
      legalAddress,
    };
  return {
    inn,
    name: "ООО «" + companies[seed % companies.length] + "»",
    kpp: inn.slice(0, 4) + "01001",
    legalAddress,
  };
}
