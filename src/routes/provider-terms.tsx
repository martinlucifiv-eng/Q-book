import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalDocuments, legalHead } from "@/lib/legal-content";

const document = legalDocuments.providerTerms;

export const Route = createFileRoute("/provider-terms")({
  head: () => ({ meta: legalHead(document) }),
  component: () => <LegalPage document={document} />,
});
