import React from "react";

const TOC = [
  { id: "litmus-test", label: "The epistemic litmus test" },
  { id: "vague-traps", label: "Five families of vague traps" },
  { id: "dissections", label: "Three worked dissections" },
  { id: "checklists", label: "Pre-quote archetype checklists" },
  { id: "contradictions", label: "Contradictions & scope drift" },
];

const VAGUE_FAMILIES = [
  {
    family: "1. Subjective / Lexical",
    examples: "modern, sleek, minimalist, clean, fresh, premium, stunning",
    meaning: "Clients picture a specific reference product, dark/light polarity, typography, or animation style — rarely the same one you picture.",
    risk: "Rebuilding visual direction after layout and responsive QA are already finished.",
    prompt: "Ask for 2–3 concrete reference URLs, brand kit readiness, and whether custom motion is expected.",
  },
  {
    family: "2. Scope-Hiding Nouns & Qualifiers",
    examples: "simple, basic, just a, straightforward, etc., and more, like Uber",
    meaning: "Simple describes the end-user feeling, not engineering simplicity. A 'simple portal' often hides auth, roles, payments, and admin tools.",
    risk: "Quoting a static brochure site when the client expects a multi-role application.",
    prompt: "Replace every qualifier with a finite, numbered list of user roles, screens, and integrations.",
  },
  {
    family: "3. Brand & Asset Assumptions",
    examples: "professional, brand-aligned, turnkey, launch-ready",
    meaning: "Often assumes finished copywriting, licensed photography, privacy/terms pages, DNS setup, and analytics are bundled automatically.",
    risk: "Stalling at handoff with placeholder text while debating who writes copy or buys stock media.",
    prompt: "Assign explicit owners for copy, photos, logo files, legal pages, domain/DNS, and hosting.",
  },
  {
    family: "4. Temporal Vagueness",
    examples: "ASAP, quickly, soon, urgent, fast turnaround, jaldi, this week",
    meaning: "Frequently tied to an unspoken investor demo, event, or campaign launch — ignoring client feedback delays and payment KYC times.",
    risk: "Committing to an impossible calendar date without rush terms or MVP scope cuts.",
    prompt: "Lock an exact calendar date, timezone, external driver, and maximum client review turnaround.",
  },
  {
    family: "5. Unverifiable NFRs",
    examples: "user-friendly, intuitive, fast, scalable, secure, SEO-friendly, seamless",
    meaning: "Broad quality goals with no pass/fail threshold. One person's 'SEO-friendly' means meta tags; another expects keyword strategy and blog copy.",
    risk: "Subjective final sign-off loops over unmeasurable targets.",
    prompt: "Convert each adjective into a testable target: viewports, WCAG AA, Lighthouse budget, expected concurrency, or compliance scope.",
  },
];

const ARCHETYPE_CHECKLISTS = [
  {
    name: "Marketing Site",
    items: [
      "Exact page count and reusable section templates",
      "2–3 reference sites and existing brand kit status",
      "Owner of copy, photos, logo, and legal policies",
      "Interactive features: forms, CMS/blog, booking, CRM sync",
      "Target launch date, timezone, and review SLA",
      "Domain/DNS, hosting platform, and maintenance owner",
      "Budget range or MVP phasing options",
    ],
  },
  {
    name: "Web App / SaaS",
    items: [
      "Top 2–3 end-to-end v1 workflows (vs deferred v2)",
      "Auth methods (email, Google, SSO) and user roles/RBAC",
      "Billing model, gateway, and whether monetization is in v1",
      "External APIs, webhooks, and legacy data imports",
      "Internal admin screens, moderation, and CSV/PDF exports",
      "Data sensitivity, compliance (GDPR/SOC2), and concurrency",
      "Beta vs production target dates and budget ceiling",
    ],
  },
  {
    name: "E-Commerce",
    items: [
      "Initial SKU count, physical vs digital, variants & bundles",
      "Payment gateways, COD, currencies, and tax handling",
      "Shipping zones, carrier integrations, and return workflow",
      "Platform preference (Shopify, WooCommerce, custom headless)",
      "Readiness of product photos, copy, pricing, and policies",
      "Reference storefronts and mobile checkout expectations",
      "Commercial go-live date (factoring gateway KYC lead time)",
    ],
  },
  {
    name: "UI/UX Design",
    items: [
      "Unique screen count, states (empty/error), and breakpoints",
      "Deliverables: wireframes, hi-fi Figma, prototype, design system",
      "Explicit confirmation that front-end code/Webflow is separate",
      "Existing brand kit vs new visual identity creation",
      "Final decision-maker and bounded revision rounds",
      "Owner of final UI copy, illustrations, and licensed imagery",
      "Accessibility targets (WCAG 2.1 AA) and handoff date",
    ],
  },
  {
    name: "Mobile App",
    items: [
      "Target OSes (iOS, Android, both) and tablet support",
      "Core v1 flows and device APIs (push, camera, GPS, offline)",
      "Existing backend API vs backend/admin built in scope",
      "Apple Developer & Google Play account ownership",
      "UI design readiness (supplied Figma vs design in scope)",
      "Internal beta (TestFlight/Play) vs public store launch date",
      "Budget envelope for MVP engineering and store services",
    ],
  },
  {
    name: "General Digital Project",
    items: [
      "Primary tangible deliverable and measurable goal",
      "Mandatory v1 inclusions and explicit exclusions",
      "Client-supplied inputs, data, credentials, and access",
      "Objective acceptance criteria and sign-off process",
      "Target completion date and interim milestone dates",
      "Budget range for scoping realistic trade-offs",
    ],
  },
];

export default function JudgementsManualPage() {
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      {/* Main readable prose column (~68ch) */}
      <article className="max-w-3xl lg:col-span-9">
        <p className="font-mono text-[12px]" style={{ color: "var(--accent)" }}>
          Field manual
        </p>
        <h1
          className="font-display mt-2 text-[36px] leading-[1.12] font-normal tracking-[-0.015em] sm:text-[42px]"
          style={{ color: "var(--text-primary)" }}
        >
          Manual Classification & Scoping Judgements
        </h1>
        <p className="mt-4 text-[16px] leading-[1.7]" style={{ color: "var(--text-secondary)" }}>
          Tools assist, but final scoping judgement stays human. This manual teaches freelancers, designers, and delivery leads how to audit raw client inquiries manually using the exact same epistemic discipline BriefReady enforces in code.
        </p>

        {/* Section 1: Epistemic Litmus Test */}
        <section id="litmus-test" className="mt-12 scroll-mt-24">
          <h2
            className="font-display text-[28px] leading-snug font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            1. The epistemic litmus test
          </h2>
          <p className="mt-3 text-[15px] leading-[1.7]" style={{ color: "var(--text-secondary)" }}>
            Before adding any line to a quote, ask one strict question: <strong>Can I highlight the exact client words proving this commitment?</strong> Apply the three-bucket test below to every clause in the message.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div
              className="rounded-[14px] border p-4"
              style={{
                backgroundColor: "var(--confirmed-bg)",
                borderColor: "var(--confirmed-border)",
              }}
            >
              <h3 className="text-[14px] font-medium" style={{ color: "var(--confirmed-fg)" }}>
                Confirmed
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                Explicit, verifiable fact stated verbatim in the client text. Two independent builders would read the exact same scope boundary.
              </p>
            </div>
            <div
              className="rounded-[14px] border p-4"
              style={{
                backgroundColor: "var(--unclear-bg)",
                borderColor: "var(--unclear-border)",
              }}
            >
              <h3 className="text-[14px] font-medium" style={{ color: "var(--unclear-fg)" }}>
                Unclear
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                Client mentioned the topic, but used a subjective adjective, scope-hiding noun, vague timeframe, or unmeasurable quality target.
              </p>
            </div>
            <div
              className="rounded-[14px] border p-4"
              style={{
                backgroundColor: "var(--missing-bg)",
                borderColor: "var(--missing-border)",
              }}
            >
              <h3 className="text-[14px] font-medium" style={{ color: "var(--missing-fg)" }}>
                Missing
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                High-impact decision completely absent from the message whose answer materially changes effort, cost, timeline, or architecture.
              </p>
            </div>
          </div>

          {/* Looks Confirmed vs Actually Unclear table */}
          <div className="proof-card mt-6 overflow-x-auto p-5">
            <h3 className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
              Looks confirmed vs actually unclear
            </h3>
            <table className="mt-3 w-full text-left text-[13px]">
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}>
                  <th className="py-2 pr-4 font-medium">Client sentence</th>
                  <th className="py-2 pr-4 font-medium">True status</th>
                  <th className="py-2 font-medium">Why it matters</th>
                </tr>
              </thead>
              <tbody style={{ color: "var(--text-secondary)" }}>
                <tr className="border-b" style={{ borderColor: "var(--border-hairline)" }}>
                  <td className="py-2.5 pr-4">&ldquo;We need a 5-page site (Home, About, Work, Pricing, Contact).&rdquo;</td>
                  <td className="py-2.5 pr-4 font-medium" style={{ color: "var(--confirmed-fg)" }}>Confirmed</td>
                  <td className="py-2.5">Exact count and page names stated verbatim.</td>
                </tr>
                <tr className="border-b" style={{ borderColor: "var(--border-hairline)" }}>
                  <td className="py-2.5 pr-4">&ldquo;Just a simple login so customers can manage orders.&rdquo;</td>
                  <td className="py-2.5 pr-4 font-medium" style={{ color: "var(--unclear-fg)" }}>Unclear</td>
                  <td className="py-2.5">Hides password reset, order status logic, roles, and admin tools.</td>
                </tr>
                <tr className="border-b" style={{ borderColor: "var(--border-hairline)" }}>
                  <td className="py-2.5 pr-4">&ldquo;Launch quickly before our trade show.&rdquo;</td>
                  <td className="py-2.5 pr-4 font-medium" style={{ color: "var(--unclear-fg)" }}>Unclear</td>
                  <td className="py-2.5">No calendar date, timezone, or asset-readiness dependency.</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">&ldquo;Accept card and UPI payments via Razorpay.&rdquo;</td>
                  <td className="py-2.5 pr-4 font-medium" style={{ color: "var(--confirmed-fg)" }}>Confirmed</td>
                  <td className="py-2.5">Specific provider and payment methods named explicitly.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 2: Five Families of Vague-Term Traps */}
        <section id="vague-traps" className="mt-12 scroll-mt-24">
          <h2
            className="font-display text-[28px] leading-snug font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            2. The five families of vague-term traps
          </h2>
          <p className="mt-3 text-[15px] leading-[1.7]" style={{ color: "var(--text-secondary)" }}>
            Trained human reviewers miss roughly half of ambiguous words under deadline pressure. Scanning systematically by category catches hidden assumptions before pricing leaves your desk.
          </p>

          <div className="mt-5 flex flex-col gap-4">
            {VAGUE_FAMILIES.map((item) => (
              <div key={item.family} className="proof-card p-5">
                <h3 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
                  {item.family}
                </h3>
                <p className="mt-1 font-mono text-[12px]" style={{ color: "var(--unclear-fg)" }}>
                  {item.examples}
                </p>
                <div className="mt-3 grid gap-3 text-[14px] leading-relaxed sm:grid-cols-3">
                  <div>
                    <p className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                      What clients usually mean
                    </p>
                    <p className="mt-1" style={{ color: "var(--text-secondary)" }}>{item.meaning}</p>
                  </div>
                  <div>
                    <p className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                      Hidden builder risk
                    </p>
                    <p className="mt-1" style={{ color: "var(--text-secondary)" }}>{item.risk}</p>
                  </div>
                  <div>
                    <p className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                      Clarifying prompt
                    </p>
                    <p className="mt-1" style={{ color: "var(--text-secondary)" }}>{item.prompt}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Three Line-by-Line Worked Dissections */}
        <section id="dissections" className="mt-12 scroll-mt-24">
          <h2
            className="font-display text-[28px] leading-snug font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            3. Three line-by-line worked dissections
          </h2>

          <div className="mt-5 flex flex-col gap-5">
            {/* Case A */}
            <div className="proof-card p-6">
              <h3 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
                Case A — The five-word request
              </h3>
              <p className="quote-rule mt-3 font-display text-[20px]" style={{ color: "var(--text-primary)" }}>
                &ldquo;Build a modern website quickly.&rdquo;
              </p>
              <ul className="mt-4 space-y-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                <li><strong style={{ color: "var(--confirmed-fg)" }}>Confirmed:</strong> &ldquo;website&rdquo; — client wants a web build. Nothing else is guaranteed.</li>
                <li><strong style={{ color: "var(--unclear-fg)" }}>Unclear:</strong> &ldquo;modern&rdquo; (subjective style), &ldquo;quickly&rdquo; (undefined deadline).</li>
                <li><strong style={{ color: "var(--missing-fg)" }}>Missing:</strong> Page count, interactive features/CMS, copy/photo ownership, brand kit, domain/hosting, budget range.</li>
              </ul>
            </div>

            {/* Case B */}
            <div className="proof-card p-6">
              <h3 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
                Case B — Informal 4-sentence WhatsApp e-commerce note
              </h3>
              <p className="quote-rule mt-3 text-[14px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                &ldquo;Hey! We need a clean, sleek e-commerce website for our studio ceramics brand — around 30 products with size/glaze options. Need card checkout and easy inventory updates. Photos are mostly ready. Can we launch ASAP before next month&rsquo;s pop-up?&rdquo;
              </p>
              <ul className="mt-4 space-y-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                <li><strong style={{ color: "var(--confirmed-fg)" }}>Confirmed:</strong> E-commerce website; ~30 products with size/glaze variants; card checkout required.</li>
                <li><strong style={{ color: "var(--unclear-fg)" }}>Unclear:</strong> &ldquo;clean, sleek&rdquo; (no references); &ldquo;mostly ready&rdquo; (how many missing photos/descriptions?); &ldquo;easy inventory updates&rdquo; (implies CMS/admin workflow); &ldquo;ASAP before next month&rsquo;s pop-up&rdquo; (exact date unknown).</li>
                <li><strong style={{ color: "var(--missing-fg)" }}>Missing:</strong> Platform preference (Shopify vs custom), shipping zones/tax rules, return flow, payment provider KYC status.</li>
              </ul>
            </div>

            {/* Case C */}
            <div className="proof-card p-6">
              <h3 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
                Case C — Rambling SaaS inquiry with Hinglish phrasing & conflict
              </h3>
              <p className="quote-rule mt-3 text-[14px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                &ldquo;Bhai simple dashboard chahiye with zero logins — just public view. Actually every customer must sign in privately to see invoices and team permissions. Razorpay bhi lagana hai and keep it scalable, bas jaldi live kar do.&rdquo;
              </p>
              <ul className="mt-4 space-y-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                <li><strong style={{ color: "var(--contradiction-fg)" }}>Contradiction:</strong> Quote A (&ldquo;zero logins — just public view&rdquo;) directly conflicts with Quote B (&ldquo;every customer must sign in privately&rdquo;). Pause quoting until resolved.</li>
                <li><strong style={{ color: "var(--confirmed-fg)" }}>Confirmed:</strong> Dashboard interface; Razorpay payment integration.</li>
                <li><strong style={{ color: "var(--unclear-fg)" }}>Unclear:</strong> &ldquo;simple&rdquo; (masking RBAC and billing), &ldquo;scalable&rdquo; (no user count), &ldquo;jaldi live kar do&rdquo; (Hinglish urgency, no calendar date).</li>
                <li><strong style={{ color: "var(--missing-fg)" }}>Missing:</strong> Role hierarchy, invoice generation rules (GST/PDF), webhook error handling, hosting budget.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 4: Archetype Checklists */}
        <section id="checklists" className="mt-12 scroll-mt-24">
          <h2
            className="font-display text-[28px] leading-snug font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            4. Manual pre-quote checklists across 6 archetypes
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {ARCHETYPE_CHECKLISTS.map((group) => (
              <div key={group.name} className="proof-card p-5">
                <h3 className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
                  {group.name}
                </h3>
                <ul className="mt-3 list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {group.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Section 5: Contradictions & Scope Drift */}
        <section id="contradictions" className="mt-12 scroll-mt-24">
          <h2
            className="font-display text-[28px] leading-snug font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            5. Detecting contradictions & writing calm follow-ups
          </h2>
          <div className="proof-card mt-4 space-y-3 p-6 text-[15px] leading-[1.7]" style={{ color: "var(--text-secondary)" }}>
            <p>
              Scope drift rarely happens in a dramatic rewrite — it slips in through casual follow-up lines like &ldquo;actually let&rsquo;s also add subscriptions&rdquo; or &ldquo;we&rsquo;ll send photos a week later.&rdquo; Whenever you receive a reply, compare it sentence-by-sentence against your original baseline.
            </p>
            <p>
              <strong style={{ color: "var(--text-primary)" }}>Pair Quote A vs Quote B neutrally:</strong> State both exact phrases without sounding defensive, explain how the switch affects effort or date, and ask which option belongs in phase 1.
            </p>
            <p>
              <strong style={{ color: "var(--text-primary)" }}>Cap questions at 5–7 items:</strong> Sending a 25-field questionnaire causes prospects to drop off or reply lazily. Rank questions by Scope, Cost, Timeline, and Blocker impact, ask only the top 5–7, and leave everything unresolved explicitly marked <strong>To be confirmed</strong> in your brief.
            </p>
          </div>
        </section>
      </article>

      {/* Sticky TOC on desktop */}
      <aside className="hidden lg:col-span-3 lg:sticky lg:top-20 lg:block lg:self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
        <div>
          <p className="mb-3 font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
            On this page
          </p>
          <nav className="flex flex-col gap-1" aria-label="Manual sections">
            {TOC.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="btn-ghost px-3 py-1.5 text-[13px]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </aside>
    </div>
  );
}
