import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalDocuments, legalHead } from "@/lib/legal-content";

const document = legalDocuments.cancellation;

export const Route = createFileRoute("/cancellation-refund-policy")({
  head: () => ({ meta: legalHead(document) }),
  component: () => <LegalPage document={document} />,
});
