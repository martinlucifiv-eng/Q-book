import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalDocuments, legalHead } from "@/lib/legal-content";

const document = legalDocuments.community;

export const Route = createFileRoute("/community-guidelines")({
  head: () => ({ meta: legalHead(document) }),
  component: () => <LegalPage document={document} />,
});
