import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalDocuments, legalHead } from "@/lib/legal-content";

const document = legalDocuments.contact;

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: legalHead(document) }),
  component: () => <LegalPage document={document} />,
});
