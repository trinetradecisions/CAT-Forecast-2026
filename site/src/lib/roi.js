// MBA opportunity-cost model. Pure functions so the numbers can be checked by hand.
// Salaries in INR per year, costs in INR total. Pre-tax, nominal (no discounting).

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
  if (!principal || !years || !ratePct) return 0;
  const r = ratePct / 1200, n = years * 12;
  const emi = (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  return emi * n - principal;
}

// Salary for `years` consecutive years. Year 1 is `first`. Each later year gets the normal raise, except
// every `every`-th year in the job, when you switch company and get `jump` instead.
export function salaryPath(first, years, raise, every, jump) {
  const out = [];
  let s = first;
  for (let y = 1; y <= years; y++) {
    if (y > 1) s *= every && (y - 1) % every === 0 ? 1 + jump : 1 + raise;
    out.push(s);
  }
  return out;
}

/**
 * inp: { salary, raise, every, jump, living, horizon, loanShare, loanRate, loanYears }
 *   salary   your CTC today (INR/yr)            raise  normal yearly raise (fraction, e.g. 0.08)
 *   every    switch company every N years (0 = never)   jump  pay rise on each switch (fraction)
 *   horizon  years compared after the MBA        living INR/yr living costs not in the fee
 * Without the MBA: today's salary keeps growing on the same rules for 2 + horizon years.
 * With the MBA: 2 years of study, then the college's salary, growing on the same rules for `horizon` years.
 */
export function computeRoi(c, inp) {
  const basis = salaryBasis(c);
  if (!c.fee || !basis) return null;
  const H = inp.horizon;
  // No-MBA path starts from today's salary: year 1 is a year from now.
  const noMba = salaryPath(inp.salary, H + 3, inp.raise, inp.every, inp.jump).slice(1); // years 1 .. H+2
  const mba = salaryPath(basis.value, H, inp.raise, inp.every, inp.jump); // post-MBA years 1 .. H
  const forgone = noMba[0] + noMba[1];
  const living = inp.living * 2;
  const stipend = c.stipend || 0;
  const interest = loanInterest((c.fee * inp.loanShare) / 100, inp.loanRate, inp.loanYears);
  const cost = c.fee + living + interest - stipend; // cash you spend on the MBA itself

  let cum = -(cost + forgone), payback = null;
  for (let k = 0; k < H; k++) {
    const gain = mba[k] - noMba[k + 2], prev = cum;
    cum += gain;
    if (payback === null && cum >= 0 && gain > 0) payback = k + -prev / gain;
  }
  const earnNo = noMba.reduce((t, x) => t + x, 0);
  const earnMba = mba.reduce((t, x) => t + x, 0) + stipend - c.fee - living - interest;
  return { basis, fee: c.fee, living, forgone, stipend, interest, cost, totalCost: cost + forgone, payback, net: cum,
           earnNo, earnMba, mbaEnd: mba[H - 1], noEnd: noMba[H + 1] };
}

export function money(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  const a = Math.abs(v), s = v < 0 ? "−" : "";
  return a >= 1e7 ? `${s}₹${(a / 1e7).toFixed(2)} Cr` : `${s}₹${(a / 1e5).toFixed(1)} L`;
}
