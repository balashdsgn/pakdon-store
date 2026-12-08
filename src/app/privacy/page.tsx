import { LegalDocument } from "@/components/editorial/LegalDocument";
import { legalDocuments } from "@/lib/content/legal";
import { editorialMetadata } from "@/lib/content/metadata";

const document = legalDocuments["privacy"];
export const metadata = editorialMetadata(
  document.title,
  document.description,
  "/privacy",
);

export default function Page() {
  return <LegalDocument slug="privacy" />;
}
