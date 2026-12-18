import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalDocuments, legalHead } from "@/lib/legal-content";

const document = legalDocuments.help;

export const Route = createFileRoute("/help")({
  head: () => ({ meta: legalHead(document) }),
  component: () => <LegalPage document={document} />,
});
