// Tara, the face of Beyond CAT (see the Beyond CAT Brand Story Bible). She is the visitor's mirror, not a guide or
// expert: a 23-year-old engineer from Meerut, one year into her first job, self-prepared for CAT 2026 and unsure an
// MBA is right for her. She speaks as a peer in short lines; the tools and data carry the answers. She is fictional
// and never claims real results. Her profile is the example profile used across the tools.
export const TARA_PROFILE = {
  category: "general", gender: "female", pwd: false, p10: "90", p12: "80", gradMode: "pct", pGrad: "80",
  discipline: "Engineering & Technology", maths: true, weMonths: "12", masters: false, profQual: false, ini: false,
};
export const TARA_STATS = [
  ["Age", "23 · Meerut"], ["Work", "BTech engineer, 1 year, still working"], ["10th · 12th · Degree", "90 · 80 · 80"],
  ["Category", "General"], ["Coaching", "None. Nights and weekends"], ["Special skill", "Overthinking"],
];

// Outfits follow the bible: office wear on workdays, hoodie for late-night prep, sweater for downtime.
const SRC = { office: "/tara/tara-blazer.webp", sweater: "/tara/tara-sweater.webp", hoodie: "/tara/tara-hoodie.webp" };

export function TaraFigure({ outfit = "office", say, className = "", height = 420 }) {
  return (
    <figure className={`relative flex flex-col items-center ${className}`}>
      {say && (
        <figcaption className="tara-bubble relative mb-4 max-w-[17rem] rounded-2xl border border-rule bg-card px-4 py-3 text-[15px] leading-snug text-ink shadow-lg">
          {say}
        </figcaption>
      )}
      <img src={SRC[outfit]} alt="Tara, the face of Beyond CAT" width={Math.round(height * 0.32)} height={height}
           className="tara-float drop-shadow-[0_18px_24px_rgba(0,0,0,0.35)]" style={{ height, width: "auto" }} decoding="async" />
      <span aria-hidden className="-mt-3 h-3 w-28 rounded-[50%] bg-black/25 blur-[3px]" />
    </figure>
  );
}

// A short line from Tara, in her own voice.
export function TaraSays({ children, className = "", label = "Tara" }) {
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <img src="/tara/tara-avatar.webp" alt="" width="44" height="44" className="h-11 w-11 shrink-0 rounded-full ring-2 ring-accent/40" />
      <div className="relative rounded-2xl rounded-tl-sm border border-rule bg-card px-4 py-2.5 text-[15px] leading-snug text-ink">
        <span className="mb-0.5 block text-[12px] font-bold uppercase tracking-wide text-accent">{label}</span>
        {children}
      </div>
    </div>
  );
}
