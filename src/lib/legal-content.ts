export interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalDocument {
  title: string;
  shortTitle: string;
  description: string;
  sections: LegalSection[];
}

export const legalDocuments = {
  terms: {
    title: "Terms of Service",
    shortTitle: "Terms",
    description: "Template marketplace terms for customers using Q to discover and book independent service providers.",
    sections: [
      {
        id: "about",
        title: "1. About these terms",
        paragraphs: [
          "These Terms of Service form an agreement between you and [Company legal name], with registered address at [Registered address] (\"Q\", \"we\", \"us\" or \"our\"). They govern your use of the Q website, applications and related services.",
          "By creating an account, confirming a booking or otherwise using Q, you confirm that you accept these Terms and our Privacy Policy. If you do not agree, do not use Q.",
        ],
      },
      {
        id: "marketplace",
        title: "2. Q is a marketplace, not the service provider",
        paragraphs: [
          "Q provides a technology platform that helps customers discover, compare, contact and book independent businesses and professionals (\"Providers\"). Q does not itself provide the beauty, healthcare, education, fitness, home, automotive, event, professional or other services listed on the platform.",
          "The contract for a booked service is between you and the Provider. The Provider is solely responsible for its services, staff, qualifications, licences, pricing, availability, safety, premises, equipment, taxes and compliance with applicable law. A verification badge means only that Q has completed its stated listing-review process; it is not a guarantee of quality, outcome or legal compliance.",
        ],
      },
      {
        id: "accounts",
        title: "3. Accounts and eligibility",
        bullets: [
          "You must be at least 18 years old and capable of entering a binding contract.",
          "Provide accurate, current information and keep your sign-in credentials secure.",
          "You are responsible for activity under your account and must tell us promptly about suspected unauthorised use.",
          "One person may not impersonate another, create an account with false details, or transfer an account without our written permission.",
        ],
      },
      {
        id: "bookings",
        title: "4. Bookings, prices and payments",
        paragraphs: [
          "A booking request is not complete until the confirmation shown on Q. Provider-managed listings may need the Provider to accept the request. Slot availability can change until the booking is confirmed.",
          "Prices shown by a Provider are supplied by that Provider. Unless a page says otherwise, payment is due directly to the Provider at the venue or at another location stated in the booking. Q does not currently collect online customer payments.",
          "Cancellation and any refund treatment are described in our Cancellation and Refund Policy and the Provider's disclosed terms. Statutory rights that cannot be excluded continue to apply.",
        ],
      },
      {
        id: "obligations",
        title: "5. Your obligations",
        bullets: [
          "Arrive on time and provide accurate booking, contact and service-requirement information.",
          "Treat Provider staff, customers and other users respectfully and follow reasonable safety and premises instructions.",
          "Pay valid charges for services you receive and communicate promptly if you need to reschedule or cancel.",
          "Review only genuine experiences and follow the Community and Review Guidelines.",
        ],
      },
      {
        id: "prohibited",
        title: "6. Prohibited use",
        bullets: [
          "Unlawful, fraudulent, misleading, abusive, discriminatory or harmful activity.",
          "Scraping, probing, bypassing security, interfering with availability or accessing another person's data.",
          "Uploading malware, infringing content or content you have no right to share.",
          "Using Q to arrange services that are illegal or that a Provider is not qualified or licensed to perform.",
          "Manipulating ratings, reviews, bookings, verification or platform metrics.",
        ],
      },
      {
        id: "liability",
        title: "7. Disclaimers and limitation of liability",
        paragraphs: [
          "Q is provided on an \"as available\" basis. To the maximum extent permitted by law, we do not warrant uninterrupted operation, the accuracy of Provider content, the availability of a particular slot, or the quality or outcome of a Provider's service.",
          "To the maximum extent permitted by law, [Company legal name] is not liable for indirect, incidental, special or consequential loss, or for acts and omissions of independent Providers. Any aggregate liability of Q arising from platform use is limited to [Liability cap or other lawyer-approved formulation]. Nothing excludes liability that applicable law does not allow us to exclude.",
        ],
      },
      {
        id: "disputes",
        title: "8. Complaints, disputes and governing law",
        paragraphs: [
          "Contact [Support email] first so we can try to resolve a platform complaint. Provider-service complaints should also be raised with the Provider. Our Contact and Grievance Redressal page explains the available channel.",
          "These Terms are governed by the laws of India, subject to the jurisdiction and dispute-resolution process determined by a qualified lawyer for [Governing State/Union Territory, India]. Proposed forum, arbitration, mediation and notice language: [Lawyer-approved dispute resolution clause].",
        ],
      },
      {
        id: "changes",
        title: "9. Changes, suspension and contact",
        paragraphs: [
          "We may update these Terms by publishing a revised version and effective date. Where required, we will provide additional notice or seek fresh acceptance. Continued use after the effective date is subject to the revised Terms.",
          "We may restrict or suspend access where reasonably necessary for security, legal compliance, fraud prevention or a material breach. Questions may be sent to [Support email] or [Registered address].",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    shortTitle: "Privacy",
    description: "Template privacy notice explaining Q account data, marketplace records, analytics, cookies, retention and privacy rights.",
    sections: [
      {
        id: "scope",
        title: "1. Who we are and scope",
        paragraphs: [
          "This Privacy Policy describes how [Company legal name], [Registered address], handles information through Q. Contact us at [Support email]. The Grievance Officer is [Grievance Officer name and email].",
          "This template is intended to support review against the Digital Personal Data Protection Act, 2023 and other applicable Indian law. It also describes GDPR-style access, correction, deletion and objection rights where those rights apply. It is not a statement that Q has achieved legal compliance.",
        ],
      },
      {
        id: "data",
        title: "2. Information we collect",
        bullets: [
          "Account details: name, email address, mobile number, password authentication records handled by our sign-in provider, account role and email-verification state.",
          "Marketplace activity: bookings, service selections, appointment status, cancellation/rescheduling activity, reviews, favourites and provider applications.",
          "Consent records: the policy versions you accept, acceptance time, whether consent came from signup or booking, and the related booking where applicable.",
          "Location choices: the city or locality you select. Precise device coordinates are requested only when you choose \"Use my current location\".",
          "Device and visit information: pages visited, referring source, country, browser, operating system, device type, time on page, page speed and errors. Click tracking is enabled on the published site.",
          "Browser preferences: theme, location choice, dismissed prompts and cookie choices saved in your browser.",
        ],
      },
      {
        id: "use",
        title: "3. Why we use information",
        bullets: [
          "Create and secure accounts, verify email addresses and provide customer, Provider and admin access.",
          "Process bookings, prevent double booking, provide support and maintain appointment records.",
          "Publish Provider listings and genuine reviews, and remember favourites and preferences.",
          "Record required policy acceptance and demonstrate the version accepted.",
          "Keep the service secure, diagnose errors, understand usage and improve Q.",
          "Meet legal obligations, prevent misuse and resolve disputes.",
        ],
      },
      {
        id: "sharing",
        title: "4. Sharing and service providers",
        paragraphs: [
          "We share booking details with the relevant Provider so it can deliver the service. Public Provider listings and review text are visible to visitors. We do not sell your personal information.",
          "Lovable Cloud provides our hosting, authentication, database and related application infrastructure. Information is processed by that provider to operate Q.",
          "We load fonts from Google Fonts, so your browser connects to Google to request font files. If you ask us to detect your location, BigDataCloud receives the latitude and longitude needed to return a locality. Their own privacy documentation explains how they handle those requests.",
          "We may disclose information where required by law, to protect users and the platform, or as part of a business transaction subject to appropriate safeguards.",
        ],
      },
      {
        id: "analytics",
        title: "5. Lovable visitor analytics",
        paragraphs: [
          "Lovable collects this data for us. Lovable's privacy policy at https://lovable.dev/privacy explains how it handles it. Lovable's analytics uses no cookies, stores nothing on the visitor's device, does not keep IP addresses and does not identify visitors.",
          "On the published site it records pages visited, where visitors came from, country, browser, operating system, device type, time on page, page speed, errors and clicks. Detailed data is kept for 90 days and daily summaries for a year. The editor preview is not counted.",
          "Where we ask first, we record clicks and other actions only after you accept. Elsewhere, we record them until you say no. If your browser sends a Global Privacy Control signal, we never record them. Your choice is saved in your browser for 6 months after you reject and 12 months after you accept.",
          "We count basic visit statistics for every visitor, whatever you choose on our cookie banner: pages visited, time on page, page speed and errors. This uses no cookies and does not identify you.",
        ],
      },
      {
        id: "cookies",
        title: "6. Cookies and browser storage",
        paragraphs: [
          "Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.",
          "Signing in to your Q account also sets the cookies and browser storage needed to keep you signed in. Q stores preferences such as theme, location and cookie choices in your browser. See the Cookie Policy for details and choices.",
        ],
      },
      {
        id: "retention",
        title: "7. Retention",
        paragraphs: [
          "We keep account and marketplace records while your account is active and afterwards only for the periods needed for support, safety, dispute resolution, fraud prevention and legal obligations. Proposed business-specific retention schedule: [Retention schedule for accounts, bookings, reviews, Provider applications and consent records].",
          "Analytics retention is described above. Browser-saved preferences remain until they expire, you clear them or you clear browser storage.",
        ],
      },
      {
        id: "rights",
        title: "8. Your rights and choices",
        bullets: [
          "Request access to, correction of or deletion of your personal data, subject to applicable exceptions.",
          "Withdraw consent for future processing where processing is based on consent; withdrawal does not change earlier lawful processing.",
          "Object to or request restriction of certain processing, and request a portable copy where applicable.",
          "Nominate another person to exercise rights in the event of death or incapacity where applicable.",
          "Complain to our Grievance Officer and, where applicable, the Data Protection Board of India or another competent authority.",
        ],
        paragraphs: [
          "Send requests to [Support email] or [Grievance Officer name and email]. We may need to verify your identity before completing a request.",
        ],
      },
      {
        id: "security-children",
        title: "9. Security, children and updates",
        paragraphs: [
          "We use access controls and row-level permissions intended to limit records to authorised users. No online service is completely secure, so keep your credentials private and tell us about suspected misuse.",
          "Q is intended for users aged 18 and over. We do not knowingly allow children to create accounts. Contact us if you believe a child has supplied personal data.",
          "We may update this Policy and will publish the revised effective date [Effective date]. Where required, we will provide additional notice or seek consent.",
        ],
      },
    ],
  },
  cancellation: {
    title: "Cancellation and Refund Policy",
    shortTitle: "Cancellations & refunds",
    description: "Template rules for appointment cancellation, provider cancellation and any refund handling on Q.",
    sections: [
      { id: "scope", title: "1. Scope", paragraphs: ["This Policy applies to bookings made through Q between customers and independent Providers. Q is not the Provider of the booked service. This template must be read with the Terms of Service and any lawful Provider-specific cancellation terms shown before booking."] },
      { id: "customer", title: "2. Customer cancellations", paragraphs: ["Q's current product rule allows a customer to cancel an eligible pending or confirmed booking until the appointment starts. The booking screen and My bookings page show the available action.", "Proposed commercial rules for late cancellation, no-shows and Provider-specific notice periods: [Lawyer-approved cancellation windows and any fee rules]. A Provider may not apply an undisclosed fee through Q."] },
      { id: "reschedule", title: "3. Rescheduling", paragraphs: ["Eligible bookings can be moved to another available slot before the original appointment starts. A rescheduled Provider-managed booking may return to pending until the Provider confirms it. A slot is not reserved until the rescheduling confirmation succeeds."] },
      { id: "provider", title: "4. Provider cancellations", bullets: ["Providers should keep availability current and avoid cancelling confirmed appointments.", "If a Provider cannot fulfil a booking, the customer should be notified promptly through the available contact channel.", "Repeated unexplained cancellations may affect listing status under the Provider Terms.", "Any mandatory consumer remedy remains unaffected by this template."] },
      { id: "refunds", title: "5. Refunds and pay-at-venue bookings", paragraphs: ["Q currently shows pay-at-venue bookings and does not collect an online customer payment. If you have not paid, there is no Q payment to refund.", "Where a Provider has collected a payment directly, that Provider is responsible for returning any amount due under applicable law and its disclosed terms. Proposed online-payment and refund-timeline language for future use: [Payment provider, refund eligibility, deduction and settlement timeline]."] },
      { id: "help", title: "6. Help and disputes", paragraphs: ["Contact the Provider first for service-specific questions. For platform help or an unresolved complaint, contact [Support email] or [Grievance Officer name and email] at [Registered address]. Include the booking reference and relevant details. Proposed response timeline: [Grievance response timeline]."] },
    ],
  },
  providerTerms: {
    title: "Provider Terms",
    shortTitle: "Provider Terms",
    description: "Template terms for independent businesses listing services and managing bookings through Q.",
    sections: [
      { id: "relationship", title: "1. Independent Provider relationship", paragraphs: ["These Provider Terms apply to every business or professional that lists on Q. Providers are independent contractors and are not employees, agents, franchisees or representatives of [Company legal name]. The Provider contracts directly with each customer for the booked service."] },
      { id: "verification", title: "2. Application and verification", bullets: ["Submit accurate business, ownership, contact, category, service, price and availability information.", "Maintain every licence, registration, qualification, insurance and permission required for the services offered.", "Provide additional verification information reasonably requested by Q.", "Do not treat approval or a verification badge as Q's endorsement or as a substitute for legal compliance.", "Tell us promptly when material business or credential information changes."] },
      { id: "conduct", title: "3. Service conduct", bullets: ["Provide services safely, professionally and in accordance with applicable law and advertised descriptions.", "Honour confirmed bookings and keep opening hours and slot availability accurate.", "Use customer booking information only to provide and support the relevant service and for lawful record keeping.", "Maintain respectful, non-discriminatory and non-abusive conduct.", "Handle complaints, cancellations and any amounts collected directly from customers lawfully and promptly."] },
      { id: "payments", title: "4. Prices, payments and commission", paragraphs: ["Providers control their service prices and must disclose mandatory charges honestly. Current Q bookings are marked pay at the venue, and the Provider is responsible for its own tax invoices, taxes and receipts.", "Proposed marketplace commercial terms: [Commission percentage or fee], [GST/other tax treatment], [settlement cycle], [refund/chargeback allocation] and [minimum payout or reserve rules]. These placeholders have no effect until replaced with lawyer- and finance-approved terms and clearly accepted by Providers."] },
      { id: "content", title: "5. Listing content and reviews", paragraphs: ["You grant Q a non-exclusive licence to display the business information and media you submit for operating and promoting the marketplace. You must own or have permission to use that material.", "Do not manipulate reviews or offer incentives for misleading ratings. Provider responses must follow the Community and Review Guidelines."] },
      { id: "suspension", title: "6. Suspension and removal", paragraphs: ["Q may pause, reject or remove a listing for inaccurate information, missing credentials, unsafe or unlawful services, repeated complaints, review manipulation, security risk or material breach. Where practical, we will explain the reason and provide a contact channel for review."] },
      { id: "liability", title: "7. Responsibility and liability", paragraphs: ["The Provider is responsible for its services, personnel, premises, equipment, customer interactions and legal compliance. Proposed Provider indemnity and liability language: [Lawyer-approved indemnity, insurance and liability clause]. Nothing removes a right or obligation that cannot lawfully be excluded."] },
      { id: "changes", title: "8. Changes and contact", paragraphs: ["We may update these Provider Terms with a revised effective date [Effective date] and, where required, notice or fresh acceptance. Questions may be sent to [Support email]. These terms are governed by the laws of India and the lawyer-approved jurisdiction clause for [Governing State/Union Territory, India]."] },
    ],
  },
  community: {
    title: "Community and Review Guidelines",
    shortTitle: "Community guidelines",
    description: "Template rules for honest reviews, respectful marketplace conduct and content moderation on Q.",
    sections: [
      { id: "purpose", title: "1. Purpose", paragraphs: ["Q should help people make informed booking decisions and help Providers build trust. Reviews and public content must be honest, relevant and respectful. These Guidelines apply to customers, Providers and anyone submitting content."] },
      { id: "eligibility", title: "2. Genuine experiences", bullets: ["Review only a service you personally received or a genuine booking experience you can describe accurately.", "Q's current review flow allows a customer to review their own completed booking once.", "Do not review your own business, a competitor, or a business in exchange for money, gifts, discounts or other incentives.", "Disclose a material connection where a genuine exception is permitted."] },
      { id: "content", title: "3. Content that is not allowed", bullets: ["False, misleading, defamatory, threatening, hateful, harassing or discriminatory content.", "Obscenity, sexual exploitation, violence or content that endangers another person.", "Another person's private contact details, financial information, medical details or other confidential information.", "Advertising, spam, irrelevant links, malware or infringing material.", "Attempts to coerce a customer or Provider into changing or removing an honest review."] },
      { id: "providers", title: "4. Provider responses", paragraphs: ["Providers may respond professionally and factually. Do not reveal booking or customer details beyond what is necessary and lawful, attack the reviewer, or offer an incentive solely for a positive rating. Proposed provider-response feature rules: [Lawyer- and product-approved response process]."] },
      { id: "moderation", title: "5. Reporting and moderation", paragraphs: ["Q may remove or restrict content that violates these Guidelines, law or the Terms, and may suspend related accounts or listings. We may preserve records needed for safety, fraud prevention and disputes.", "Report concerns to [Support email] with the Provider name, review text and reason. Proposed appeal process and timeline: [Moderation appeal process and timeline]. We do not promise to remove a review simply because it is negative."] },
      { id: "law", title: "6. Applicable terms", paragraphs: ["These Guidelines supplement the Terms of Service and Provider Terms. Contact [Grievance Officer name and email] for a grievance that cannot be resolved through ordinary support."] },
    ],
  },
  cookies: {
    title: "Cookie Policy",
    shortTitle: "Cookies",
    description: "How Q uses necessary cookies, browser preferences and consent-controlled analytics on the published site.",
    sections: [
      { id: "overview", title: "1. Overview", paragraphs: ["This Policy explains cookies and similar browser storage used by [Company legal name] on Q. It should be read with the Privacy Policy. You can change optional analytics choices through Cookie settings in the footer."] },
      { id: "necessary", title: "2. Strictly necessary hosting and sign-in", paragraphs: ["Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.", "When you sign in, the sign-in service sets the cookies and browser storage needed to authenticate and keep your session available. These are necessary for the account service and are not optional advertising cookies."] },
      { id: "preferences", title: "3. Q preferences saved in your browser", bullets: ["Theme: remembers light or dark mode.", "Location and prompt choices: remembers the city or locality you select and whether you dismissed the location prompt.", "Cookie choices: remembers your analytics decision and when it should be asked again.", "Authentication storage: keeps your Q session available as required by the sign-in service."] },
      { id: "analytics", title: "4. Visitor analytics", paragraphs: ["Lovable's analytics uses no cookies, stores nothing on the visitor's device, does not keep IP addresses and does not identify visitors. It records pages visited, referring source, country, browser, operating system, device type, time on page, page speed, errors and clicks. Detailed data is kept for 90 days and daily summaries for a year.", "Where we ask first, we record clicks and other actions only after you accept. Elsewhere, we record them until you say no. If your browser sends a Global Privacy Control signal, we never record them.", "We count basic visit statistics for every visitor, whatever you choose on our cookie banner: pages visited, time on page, page speed and errors. This uses no cookies and does not identify you."] },
      { id: "choices", title: "5. Your choices", paragraphs: ["The cookie dialog offers Reject all, Accept all and Cookie settings. Necessary hosting and sign-in functions remain on. Analytics can be accepted or rejected independently.", "Your choice is saved in your browser for 6 months after you reject and 12 months after you accept. A Global Privacy Control signal applies even over a saved acceptance. You can reopen Cookie settings from the footer without clearing your choice first.", "Browser controls can also clear cookies and local storage. Clearing them may sign you out and reset theme, location and consent preferences."] },
      { id: "external", title: "6. External requests", paragraphs: ["Google Fonts delivers typefaces requested by your browser. BigDataCloud receives coordinates only when you choose automatic location detection. These are not advertising tags on Q. Their own privacy documentation describes their handling of those requests."] },
      { id: "updates", title: "7. Updates and contact", paragraphs: ["We may update this Policy when our tools or legal obligations change. Effective date: [Effective date]. Questions: [Support email] or [Grievance Officer name and email], [Registered address]."] },
    ],
  },
  contact: {
    title: "Contact and Grievance Redressal",
    shortTitle: "Contact & grievances",
    description: "Template support and grievance contact details for Q customers, providers and other users.",
    sections: [
      { id: "support", title: "1. Customer and Provider support", paragraphs: ["For booking, account, listing, review or technical help, email [Support email]. Include your registered email address and, where relevant, the booking reference or Provider name. Do not email passwords or full payment-card details.", "Postal address: [Company legal name], [Registered address]. Support hours: [Support hours and time zone]. Typical first-response target: [Support response timeline]."] },
      { id: "grievance", title: "2. Grievance Officer", paragraphs: ["Grievance Officer: [Grievance Officer name and email]. Address: [Registered address].", "You may escalate a privacy, safety, content, account or marketplace complaint that ordinary support has not resolved. Provide a clear description, relevant dates and references, the outcome you seek and a way to contact you."] },
      { id: "process", title: "3. Grievance process", bullets: ["We acknowledge the complaint within [Acknowledgement timeline].", "We may verify your identity and request information needed to investigate.", "We aim to resolve the complaint within [Resolution timeline], subject to applicable statutory timelines.", "We communicate the outcome using the contact details supplied.", "Where required, records of the complaint and response are retained under [Grievance record retention schedule]."] },
      { id: "provider-disputes", title: "4. Provider-service disputes", paragraphs: ["Q connects customers with independent Providers and does not itself perform their services. Contact the Provider about service quality, staff conduct, premises or charges, and contact Q about platform behavior, listings, bookings or misuse. Q may review platform action but cannot guarantee a particular commercial outcome from an independent Provider."] },
      { id: "urgent", title: "5. Urgent safety issues", paragraphs: ["Q is not an emergency service. If anyone is in immediate danger or needs urgent medical or police assistance, contact the appropriate local emergency authority first. You can then report the platform-related issue to [Support email] or [Grievance Officer name and email]."] },
    ],
  },
  help: {
    title: "Help and Frequently Asked Questions",
    shortTitle: "Help / FAQ",
    description: "Practical answers about Q accounts, bookings, cancellations, reviews, provider verification and support.",
    sections: [
      { id: "booking", title: "How do I book a service?", paragraphs: ["Open a Provider, choose a service, select an available date and time, then review the details and confirm. You need a signed-in account at confirmation. Provider-managed listings may show Awaiting confirmation until the business accepts. Built-in demonstration listings may be confirmed immediately."] },
      { id: "payment", title: "How do I pay?", paragraphs: ["Q currently shows pay-at-venue bookings. Pay the Provider directly using the payment methods it accepts. The booking total shown on Q is the listed service price; ask the Provider about any additional charge before agreeing to it."] },
      { id: "change", title: "How do I reschedule or cancel?", paragraphs: ["Open My bookings and choose Reschedule or Cancel on an eligible upcoming booking. Rescheduling shows currently available slots. A Provider-managed booking may need fresh confirmation after it moves. The current rule allows cancellation until the appointment starts."] },
      { id: "status", title: "What do booking statuses mean?", bullets: ["Awaiting confirmation: the Provider has not accepted the request yet.", "Confirmed: the appointment is booked.", "Completed: the appointment has been marked complete and may be eligible for review.", "Cancelled: the booking is no longer active."] },
      { id: "reviews", title: "How do reviews and favourites work?", paragraphs: ["You can leave one review for your own completed booking. Use the heart on a Provider card to save it to the Saved tab in your dashboard. Reviews must follow the Community and Review Guidelines."] },
      { id: "account", title: "How do I verify my email or reset my password?", paragraphs: ["After signup, open the verification link sent to your email. You can resend it from the verification panel. To reset a password, choose Forgot password?, enter your email and use the newest reset email you receive. Earlier reset links may stop working."] },
      { id: "provider", title: "How do I list and verify a business?", paragraphs: ["Choose List your business, complete the application and submit it while signed in. An admin reviews the pending application. Approval makes the listing public and unlocks Provider tools; rejection keeps it out of public results. Keep services, prices, hours and contact details current in the Provider dashboard."] },
      { id: "location", title: "How does location work?", paragraphs: ["Pick a city manually or choose Use my current location. Automatic detection asks your browser for coordinates and sends them to BigDataCloud to identify a locality. Q remembers your selected city in browser storage so it can recommend relevant listings."] },
      { id: "cookies", title: "How do I change cookie choices?", paragraphs: ["Choose Cookie settings in the footer. Necessary hosting and sign-in functions remain on. You can accept or reject analytics and save the choice. Basic visit statistics are still counted without cookies or identifying you, as explained in the Cookie Policy."] },
      { id: "support", title: "Still need help?", paragraphs: ["Email [Support email] with your booking reference or Provider name. For an unresolved complaint, contact [Grievance Officer name and email]. See the Contact and Grievance Redressal page for the full template process."] },
    ],
  },
} satisfies Record<string, LegalDocument>;

export function legalHead(document: LegalDocument) {
  return [
    { title: `${document.title} — Q` },
    { name: "description", content: document.description },
    { property: "og:title", content: `${document.title} — Q` },
    { property: "og:description", content: document.description },
    { property: "og:type", content: "article" },
    { name: "twitter:card", content: "summary" },
  ];
}
