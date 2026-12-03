import { CONTACT_EMAIL, PageHeader } from "../components/ui.jsx";

// Plain-English privacy page: what the site stores, where, and why. Keep it in step with the code.
const ITEMS = [
  ["No account, no login", "You never sign up to use any tool. We don't ask for your phone number."],
  ["Your marks stay in your browser", "What you type into the call predictor and MBA calculator is saved only in your own browser (local storage), so it's there when you come back. It isn't sent to us."],
  ["Visit counts", "We use Vercel Web Analytics to count page views. It doesn't use cookies and doesn't identify you."],
  ["The public counters", "\"Have checked their calls\" and \"have downloaded so far\" add 1 at a free counter service (Abacus) when you use a tool. Only the +1 is sent, nothing about you."],
  ["Emails, only if you give one", "If you sign up for the Daily Brief or results-day alerts, or send a tool request, your email (and the college or request you type) is saved in a private Google Sheet. We use it only to send the brief, those updates, or a reply to you. Reply to any email and we'll delete it."],
  ["Sharing", "The share buttons send only the text you see, to the app you pick."],
  ["Who else is involved", "Vercel hosts the site. Google stores the sign-up sheet. Abacus keeps the counters. We don't sell or share anything with anyone else, and there are no ads or trackers."],
];

export default function Privacy() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Privacy">What this site stores, where, and why. Short version: almost nothing, and nothing you didn't choose to give.</PageHeader>
      <dl className="grid gap-3">
        {ITEMS.map(([t, d]) => (
          <div key={t} className="rounded-[5px] border border-rule bg-card px-5 py-4">
            <dt className="font-bold text-ink">{t}</dt>
            <dd className="mt-1 text-[15px] leading-relaxed text-ink-soft">{d}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 text-[15px] text-ink-soft">
        Questions, or want your email removed? <a href={`mailto:${CONTACT_EMAIL}?subject=Privacy`}>{CONTACT_EMAIL}</a>
      </p>
      <p className="mt-2 text-[13px] text-muted">Last updated 2 December 2026.</p>
    </div>
  );
}
