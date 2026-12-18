import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalDocuments, legalHead } from "@/lib/legal-content";

const document = legalDocuments.privacy;

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: legalHead(document) }),
  component: () => <LegalPage document={document} />,
});
