import { Chat } from "../components/Tara.jsx";

const LOST = [
  { who: "tara", mood: "surprised", text: "Wait, this page doesn't exist?" },
  { who: "kit", mood: "calm", text: "It doesn't. The tools are all one click away." },
];

export default function NotFound() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-[40px] text-ink sm:text-[52px]">Page not found</h1>
      <p className="mt-3 text-[17px] text-ink-soft">The link may be old or mistyped.</p>
      <Chat lines={LOST} reserve className="mt-8 max-w-md" />
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="/call-predictor?mode=call" className="rounded-md bg-accent px-5 py-2.5 text-[15px] font-bold text-paper no-underline hover:bg-accent-strong">Check my calls</a>
        <a href="/" className="rounded-md border border-rule px-5 py-2.5 text-[15px] font-bold text-ink no-underline hover:border-accent">Go to the home page</a>
      </div>
    </div>
  );
}
