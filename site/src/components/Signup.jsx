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

// Top-of-page box on inner pages: after CAT, the most wanted next thing is knowing whether you'll get calls.
export default function Signup({ page, className = "" }) {
  if (!SIGNUP_URL) return null;
  return (
    <section aria-labelledby="signup-h" className={`rounded-[5px] border border-accent/30 bg-card px-6 py-5 ${className}`}>
      <h2 id="signup-h" className="text-[22px] text-ink">Will you get an IIM call?</h2>
      <p className="mt-1 max-w-3xl text-[15px] leading-relaxed text-ink-soft">
        <a href="#/call-predictor" className="font-semibold">Check your calls now</a> against 29 colleges' official shortlisting rules.
        Leave your email and we'll tell you when CAT results are out and cut-offs are updated.
      </p>
      <SignupForm page={page} product="Results-day alert" button="Notify me" doneText="We'll email you when CAT results are out." />
    </section>
  );
}
