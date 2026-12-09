export function bannerPhotoSizes(id: string, hero = true) {
  return hero
    ? `(max-width:767px) ${id === "promo" ? "12.5rem" : "14.25rem"}, (max-width:1199px) min(44vw, 20rem), 20.4rem`
    : "(max-width:767px) 48vw, 17rem";
}
