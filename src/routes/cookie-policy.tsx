import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalDocuments, legalHead } from "@/lib/legal-content";

const document = legalDocuments.cookies;

export const Route = createFileRoute("/cookie-policy")({
  head: () => ({ meta: legalHead(document) }),
  component: () => <LegalPage document={document} />,
});
