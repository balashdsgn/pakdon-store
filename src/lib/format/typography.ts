/** Keep Russian prepositions and short conjunctions with the following word in running copy. */
export function bindShortWords(text: string) {
  return text.replace(
    /(?<![\p{L}\d])(в|во|к|ко|с|со|и|а|о|об|у|на|по|от|до|для|за|из|не|ни|но|да|без|при|под|над|про|через|или|что|как|это|все) +(?=\S)/giu,
    "$1\u00a0",
  );
}
