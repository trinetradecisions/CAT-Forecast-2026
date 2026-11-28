// MBA return-on-investment model. Pure functions so the numbers can be checked by hand.
// All money is INR per year (salaries) or INR total (costs). Pre-tax, nominal (no discounting).

// Post-MBA starting salary: the college's own final-placement median, else its average, else NIRF's median.
export function salaryBasis(c) {
  if (c.median) return { value: c.median, kind: "Median", period: c.median_info?.period, source: c.median_info?.source, note: c.median_info?.note };
  if (c.average) return { value: c.average, kind: "Average", period: c.average_info?.period, source: c.average_info?.source, note: c.average_info?.note };
  if (c.nirf_median)
    return { value: c.nirf_median, kind: "NIRF median", period: `graduated ${c.nirf_batch}`, source: c.nirf_source,
             note: "Median of all 2-year PG programmes the institute reports to NIRF." };
  return null;
}

// Total interest on a loan of `principal` at `ratePct` a year, repaid by monthly EMI over `years`.
export function loanInterest(principal, ratePct, years) {
  if (!principal || !years) return 0;
  const r = ratePct / 1200, n = years * 12;
  if (r === 0) return 0;
  const emi = (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  return emi * n - principal;
}

/**
 * inp: { salary, raise, postRaise, living, horizon, loanShare, loanRate, loanYears }
 *   salary     current CTC (INR/yr; 0 for freshers)        raise      % yearly raise if you stay in your job
 *   postRaise  % yearly raise after the MBA                living     INR/yr living costs not covered by the fee
 *   horizon    years compared after graduating             loanShare  0-100, % of the fee taken as a loan
 */
export function computeRoi(c, inp) {
  const basis = salaryBasis(c);
  if (!c.fee || !basis) return null;
  const g = inp.raise / 100, gm = inp.postRaise / 100;
  const stay = (t) => inp.salary * (1 + g) ** t; // salary in year t (t = 1, 2, ...) if you stay
  const forgone = stay(1) + stay(2);
  const living = inp.living * 2;
  const stipend = c.stipend || 0;
  const interest = loanInterest((c.fee * inp.loanShare) / 100, inp.loanRate, inp.loanYears);
  const cost = c.fee + living + forgone + interest - stipend;

  let cum = -cost, payback = null;
  const years = [];
  for (let k = 1; k <= inp.horizon; k++) {
    const mba = basis.value * (1 + gm) ** (k - 1);
    const alt = stay(k + 2);
    const prev = cum;
    cum += mba - alt;
    if (payback === null && cum >= 0 && mba - alt > 0) payback = k - 1 + -prev / (mba - alt); // years after graduating
    years.push({ k, mba, alt, cum });
  }
  return { basis, fee: c.fee, living, forgone, stipend, interest, cost, payback, net: cum, years };
}

const L = 1e5;
export const lakh = (v, d = 1) => `₹${(v / L).toFixed(d).replace(/\.0+$/, "")} L`;
export function money(v) {
  if (v === null || v === undefined) return "—";
  const a = Math.abs(v), s = v < 0 ? "−" : "";
  return a >= 1e7 ? `${s}₹${(a / 1e7).toFixed(2)} Cr` : `${s}₹${(a / L).toFixed(1)} L`;
}
