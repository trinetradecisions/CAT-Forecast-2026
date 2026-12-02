import { useState } from "react";

// Google Apps Script web-app URL that appends sign-ups to the owner's Google Sheet
// (script: tools/google-sheet-signup.gs). While empty, sign-up forms are not shown.
export const SIGNUP_URL = "https://script.google.com/macros/s/AKfycbxZTzUtbZ5wCoW3-pohvDTfNkpw6zIVSuCtoT7wizqwJjeepUuiOMoQj3kYZ-bfMK4_NQ/exec";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const input = "w-full rounded-md border border-rule bg-paper px-3.5 py-2.5 text-[15px] text-ink placeholder:text-muted focus:border-accent focus:outline-none";

// Email (+ optional college) form that saves to the sign-up sheet. `product` is recorded in the sheet.
export function SignupForm({ page, product, button = "Get notified", doneText, collegePlaceholder = "College you're aiming for (optional)", stacked = false }) {
  const [email, setEmail] = useState("");
  const [college, setCollege] = useState("");
  const [status, setStatus] = useState("idle"); // idle | invalid | sending | done | exists | error
  if (!SIGNUP_URL) return null;

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!EMAIL_RE.test(email.trim())) { setStatus("invalid"); return; }
    setStatus("sending");
    // Form-encoded body keeps this a "simple" request (no CORS preflight, which Apps Script can't answer).
    const body = new URLSearchParams({
      email: email.trim(), college: college.trim(), product, page,
      website: form.website.value, // honeypot: real people leave it empty
    });
    let r;
    try {
      r = await fetch(SIGNUP_URL, { method: "POST", body });
    } catch {
      // Network or CORS failure before any response: send it opaquely; the sheet still records it.
      try { await fetch(SIGNUP_URL, { method: "POST", body, mode: "no-cors" }); setStatus("done"); }
      catch { setStatus("error"); }
      return;
    }
    try {
      const { result } = await r.json();
      setStatus(result === "exists" ? "exists" : result === "ok" ? "done" : result === "invalid" ? "invalid" : "error");
    } catch {
      setStatus("error"); // non-JSON reply, e.g. a 404 or an Apps Script error page
    }
  }

  if (status === "done" || status === "exists")
    return <p role="status" className="mt-3 text-[15px] font-medium text-good">{status === "exists" ? "You're already on our list. " : "You're on the list. "}{doneText}</p>;

  return (
    <>
      <form onSubmit={submit} className={`mt-3 grid gap-3 ${stacked ? "grid-cols-[1fr_auto]" : "sm:grid-cols-[1.3fr_1fr_auto]"}`} noValidate>
        <label className="block">
          <span className="sr-only">Email address</span>
          <input id={`email-${page}`} name="email" type="email" required autoComplete="email" placeholder="Your email" value={email} className={input}
                 onChange={(e) => { setEmail(e.target.value); if (status !== "sending") setStatus("idle"); }} />
        </label>
        {!stacked && (
        <label className="block">
            <span className="sr-only">{collegePlaceholder}</span>
            <input id={`college-${page}`} name="college" type="text" maxLength={100} placeholder={collegePlaceholder} value={college} className={input}
                   onChange={(e) => setCollege(e.target.value)} />
          </label>
        )}
        {/* honeypot, hidden from people and screen readers */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <button type="submit" disabled={status === "sending"}
                className="rounded-md bg-accent px-5 py-2.5 text-[15px] font-semibold text-paper hover:bg-accent-strong disabled:opacity-60">
          {status === "sending" ? "Adding…" : button}
        </button>
      </form>
      {status === "invalid" && <p role="alert" className="mt-2 text-[14px] text-warn">Please enter a valid email address.</p>}
      {status === "error" && <p role="alert" className="mt-2 text-[14px] text-warn">Something went wrong. Please try again in a moment.</p>}
      <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
        Optional. We save only your email{stacked ? "" : " (and the college, if you add one)"} in a private sheet, to send updates about our free CAT and MBA tools.
        Reply to any email to be removed.
      </p>
    </>
  );
}

// "Missing a tool?" box: what the visitor wants us to build, plus their email so we can tell them when it's live.
// Saved to the "Requests" tab of the sign-up sheet (tools/google-sheet-signup.gs).
export function FeatureRequest({ page = "home", className = "" }) {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | empty | invalid | sending | done | error
  if (!SIGNUP_URL) return null;

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!message.trim()) { setStatus("empty"); return; }
    if (!EMAIL_RE.test(email.trim())) { setStatus("invalid"); return; }
    setStatus("sending");
    const body = new URLSearchParams({
      email: email.trim(), message: message.trim().slice(0, 1000), product: "Feature request", page,
      website: form.website.value, // honeypot
    });
    try {
      const r = await fetch(SIGNUP_URL, { method: "POST", body });
      const { result } = await r.json();
      setStatus(result === "ok" ? "done" : result === "invalid" ? "invalid" : "error");
    } catch {
      // CORS or network trouble before a readable reply: send opaquely, the sheet still records it.
      try { await fetch(SIGNUP_URL, { method: "POST", body, mode: "no-cors" }); setStatus("done"); }
      catch { setStatus("error"); }
    }
  }

  const reset = () => { if (status !== "sending") setStatus("idle"); };
  return (
    <section aria-labelledby="request-h" className={`rounded-[5px] border border-accent/30 bg-card p-6 ${className}`}>
      <p className="text-[13px] font-semibold uppercase tracking-wide text-accent">Missing a tool?</p>
      <h2 id="request-h" className="mt-1 text-[24px] leading-tight text-ink">Tell us what you need. We'll build it.</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
        Stuck on something between your CAT score and your IIM offer? Ask for it. We build the most-requested tools first.
      </p>
      {status === "done" ? (
        <p role="status" className="mt-4 text-[15px] font-medium text-good">
          Thanks, we've got your request. We'll email you when it's ready.
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-4 grid gap-3">
          <label className="block">
            <span className="mb-1 block text-[14px] font-medium text-ink">What should we build?</span>
            <textarea name="message" rows={3} maxLength={1000} value={message} className={`${input} resize-y`}
                      placeholder="e.g. a WAT-PI topic list, a GD practice tool, cut-offs for my college…"
                      onChange={(e) => { setMessage(e.target.value); reset(); }} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[14px] font-medium text-ink">Your email</span>
            <input name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} className={input}
                   onChange={(e) => { setEmail(e.target.value); reset(); }} />
          </label>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <button type="submit" disabled={status === "sending"}
                  className="rounded-md bg-accent px-5 py-2.5 text-[15px] font-semibold text-paper hover:bg-accent-strong disabled:opacity-60">
            {status === "sending" ? "Sending…" : "Send request"}
          </button>
          {status === "empty" && <p role="alert" className="text-[14px] text-warn">Tell us what you'd like us to build.</p>}
          {status === "invalid" && <p role="alert" className="text-[14px] text-warn">Please enter a valid email address.</p>}
          {status === "error" && <p role="alert" className="text-[14px] text-warn">Something went wrong. Please try again in a moment.</p>}
          <p className="text-[12.5px] leading-relaxed text-muted">We use your email only to reply about this request.</p>
        </form>
      )}
    </section>
  );
}

// Top-of-page box on inner pages: after CAT, the most wanted next thing is knowing whether you'll get calls.
export default function Signup({ page, className = "" }) {
  if (!SIGNUP_URL) return null;
  return (
    <section aria-labelledby="signup-h" className={`rounded-[5px] border border-accent/30 bg-card px-6 py-5 ${className}`}>
      <h2 id="signup-h" className="text-[22px] text-ink">Get an email when CAT results are out</h2>
      <p className="mt-1 max-w-3xl text-[15px] leading-relaxed text-ink-soft">
        One email on results day, and another when colleges publish new cut-offs or change their rules. No spam, no coaching sales calls.
        {page !== "call-predictor" && <> Meanwhile, <a href="/call-predictor" className="font-semibold">check your calls</a>.</>}
      </p>
      <SignupForm page={page} product="Results-day alert" button="Notify me" doneText="We'll email you when CAT results are out." />
    </section>
  );
}
