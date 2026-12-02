// Maya, the site's guide character (an illustrated character, not a real person). One look everywhere:
// a full figure on big moments, a round avatar with a speech bubble for short guidance.
const SRC = { blazer: "/maya/maya-blazer.webp", sweater: "/maya/maya-sweater.webp", hoodie: "/maya/maya-hoodie.webp" };

export function MayaFigure({ outfit = "blazer", say, className = "", height = 420 }) {
  return (
    <figure className={`relative flex flex-col items-center ${className}`}>
      {say && (
        <figcaption className="maya-bubble relative mb-4 max-w-[17rem] rounded-2xl border border-rule bg-card px-4 py-3 text-[14.5px] leading-snug text-ink shadow-lg">
          {say}
        </figcaption>
      )}
      <img src={SRC[outfit]} alt="Maya, the Beyond CAT guide" width={Math.round(height * 0.32)} height={height}
           className="maya-float drop-shadow-[0_18px_24px_rgba(0,0,0,0.35)]" style={{ height, width: "auto" }} loading="eager" decoding="async" />
      <span aria-hidden className="-mt-3 h-3 w-28 rounded-[50%] bg-black/25 blur-[3px]" />
    </figure>
  );
}

export function MayaSays({ children, className = "" }) {
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <img src="/maya/maya-avatar.webp" alt="" width="44" height="44" className="h-11 w-11 shrink-0 rounded-full ring-2 ring-accent/40" />
      <p className="maya-bubble-left relative rounded-2xl rounded-tl-sm border border-rule bg-card px-4 py-2.5 text-[14.5px] leading-snug text-ink">
        <span className="mb-0.5 block text-[12px] font-bold uppercase tracking-wide text-accent">Maya</span>
        {children}
      </p>
    </div>
  );
}
