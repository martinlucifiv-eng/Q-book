import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Building2, Mail, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { LegalDocument } from "@/lib/legal-content";

export function LegalPage({ document }: { document: LegalDocument }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <Link to="/" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to Q
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
        <aside className="hidden lg:block">
          <nav aria-label="On this page" className="sticky top-24 rounded-2xl border border-border bg-card p-4">
            <p className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">On this page</p>
            <ol className="mt-3 space-y-1">
              {document.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="block rounded-lg px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="min-w-0 max-w-3xl">
          <Badge variant="outline" className="border-warning/40 bg-warning/10 text-warning-foreground">TEMPLATE — NOT LEGAL ADVICE</Badge>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{document.title}</h1>
          <p className="mt-3 text-base text-muted-foreground">{document.description}</p>
          <p className="mt-3 text-xs font-medium text-muted-foreground">Effective date: [Effective date]</p>

          <div role="note" className="mt-6 flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm text-warning-foreground">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" />
            <p>
              <strong>Lawyer review required.</strong> This is a drafting template, not legal advice. A qualified lawyer must review it and replace every placeholder before [Company legal name] relies on it.
            </p>
          </div>

          <dl className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-4 text-sm sm:grid-cols-3 sm:p-5">
            <div className="flex items-start gap-2">
              <Building2 className="mt-0.5 size-4 shrink-0 text-primary" />
              <div><dt className="font-semibold">Legal entity</dt><dd className="mt-1 text-muted-foreground">[Company legal name]</dd></div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              <div><dt className="font-semibold">Address</dt><dd className="mt-1 break-words text-muted-foreground">[Registered address]</dd></div>
            </div>
            <div className="flex items-start gap-2">
              <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
              <div><dt className="font-semibold">Support</dt><dd className="mt-1 break-words text-muted-foreground">[Support email]</dd></div>
            </div>
          </dl>

          <div className="mt-10 space-y-10">
            {document.sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{section.title}</h2>
                {section.paragraphs?.map((paragraph) => (
                  <p key={paragraph} className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">{paragraph}</p>
                ))}
                {section.bullets && (
                  <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-muted-foreground sm:text-base">
                    {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <footer className="mt-12 rounded-2xl border border-border bg-surface p-5 text-sm text-muted-foreground">
            Grievance contact: [Grievance Officer name and email] · Governing location placeholder: [Governing State/Union Territory, India]
          </footer>
        </article>
      </div>
    </div>
  );
}
