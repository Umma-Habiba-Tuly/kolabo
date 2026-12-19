# Decisions that differ from docs/plan/PLAN.md

Decided by the project owner on 2026-12-20, or needed to carry those decisions out.

- **Kolabo is the middleman.** The business pays Kolabo when the creator accepts. The money is held until the
  post is approved. Advance and balance percentages are gone. Payments are simulated.
- **Refunds.** A business can ask for all or part back; a creator can offer it. Either side answers within 48 hours;
  if they cannot agree, the business opens a dispute.
- **Disputes.** Kolabo decides where the held money goes, and may order an extra payment.
- **Product (barter) deals.** A creator who cancels or never posts, and keeps the product, owes its agreed value
  within 7 days. Unpaid, it becomes a dispute automatically. The business can confirm the product came back.
- **Sign-in.** Email and password with an emailed 6-digit code to confirm, and forgot password. Public pages offer
  business and creator only; staff sign in at `/admin`.
- **Sample people stay**, share one demo password, and cannot have it changed or reset from the site.
- **One Node.js process with a SQLite file** (instead of the earlier Supabase idea): the rules already written for
  the demo run unchanged on the server, and there is one thing to install.
- **Astra review:** postponed. **Field testing with real people:** not done.
