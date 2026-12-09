import { RouteTransition } from "@/components/layout/RouteTransition";
import { LegalDocument } from "@/components/editorial/LegalDocument";
import { legalDocuments } from "@/lib/content/legal";
import { editorialMetadata } from "@/lib/content/metadata";

const document = legalDocuments["offer"];
export const metadata = editorialMetadata(
  document.title,
  document.description,
  "/offer",
  "/images/banners/finance.webp",
);

export default function Page() {
  return (
    <RouteTransition>
      <LegalDocument slug="offer" />
    </RouteTransition>
  );
}
