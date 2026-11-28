// MBA opportunity-cost model (money only). Pure functions so the numbers can be checked by hand.
// Salaries INR per year (CTC), costs INR. Nominal unless a discount rate is given.

// Post-MBA starting salary: the college's own final-placement median, else its average, else NIRF's median.
export function salaryBasis(c) {
  if (c.median) return { value: c.median, kind: "Median", period: c.median_info?.period, source: c.median_info?.source, note: c.median_info?.note };
  if (c.average) return { value: c.average, kind: "Average", period: c.average_info?.period, source: c.average_info?.source, note: c.average_info?.note };
  if (c.nirf_median)
    return { value: c.nirf_median, kind: "NIRF median", period: `graduated ${c.nirf_batch}`, source: c.nirf_source,
             note: "Median of all 2-year PG programmes the institute reports to NIRF." };
  return null;
}

// Income tax under India's new tax regime, FY 2025-26 rates (Budget 2025): standard deduction Rs 75,000;
// slabs 0-4 L nil, 4-8 L 5%, 8-12 L 10%, 12-16 L 15%, 16-20 L 20%, 20-24 L 25%, above 24 L 30%;
// no tax up to Rs 12 L taxable income (section 87A rebate); surcharge 10% above 50 L, 15% above 1 Cr,
// 25% above 2 Cr; 4% health & education cess. Marginal relief is ignored, so it's a close approximation.
const SLABS = [[4e5, 0], [8e5, 0.05], [12e5, 0.1], [16e5, 0.15], [20e5, 0.2], [24e5, 0.25], [Infinity, 0.3]];
export function incomeTax(ctc) {
  const ti = Math.max(0, ctc - 75000);
  if (ti <= 12e5) return 0;
  let tax = 0, lo = 0;
  for (const [hi, rate] of SLABS) {
    if (ti > lo) tax += (Math.min(ti, hi) - lo) * rate;
    lo = hi;
  }
  const sur = ti > 2e7 ? 0.25 : ti > 1e7 ? 0.15 : ti > 5e6 ? 0.1 : 0;
  return tax * (1 + sur) * 1.04;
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
 * inp: { salary, raise, every, jump, living, oneTime, horizon, tax, discount, loanShare, loanRate, loanYears }
 * Year 1 is the next 12 months. Without the MBA you work years 1 .. H+2. With it, years 1-2 are study
 * (fee split over both years, living costs, one-time costs in year 1, summer stipend in year 1), then
 * years 3 .. H+2 at the college's salary. Loan interest is spread evenly over the repayment years after the MBA.
 * Every year's money is taxed (if `tax`) and divided by (1 + discount)^year (if `discount` > 0).
 */
export function computeRoi(c, inp) {
  const basis = salaryBasis(c);
  if (!c.fee || !basis) return null;
  const H = inp.horizon, T = H + 2;
  const net = (s) => (inp.tax ? s - incomeTax(s) : s);
  const pv = (x, t) => x / (1 + inp.discount) ** t;
  const noMba = salaryPath(inp.salary, T + 1, inp.raise, inp.every, inp.jump).slice(1); // years 1 .. T
  const post = salaryPath(basis.value, H, inp.raise, inp.every, inp.jump); // years 3 .. T
  const stipend = c.stipend || 0;
  const interest = loanInterest((c.fee * inp.loanShare) / 100, inp.loanRate, inp.loanYears);
  const loanYrs = Math.min(inp.loanYears || 0, H);

  let earnNo = 0, earnMba = 0, forgone = 0, spend = 0, cum = 0, payback = null;
  for (let t = 1; t <= T; t++) {
    const no = pv(net(noMba[t - 1]), t);
    let mba;
    if (t <= 2) {
      const out = c.fee / 2 + inp.living + (t === 1 ? inp.oneTime : 0);
      mba = pv((t === 1 ? stipend : 0) - out, t);
      forgone += no; spend += pv(out, t);
    } else {
      const loanCost = interest && t - 2 <= loanYrs ? interest / loanYrs : 0;
      mba = pv(net(post[t - 3]) - loanCost, t);
      if (loanCost) spend += pv(loanCost, t);
    }
    earnNo += no; earnMba += mba;
    const prev = cum;
    cum += mba - no;
    if (t > 2 && payback === null && cum >= 0 && mba - no > 0) payback = t - 3 + -prev / (mba - no);
  }
  return {
    basis, fee: c.fee, interest, stipend, forgone, spend, totalCost: forgone + spend - pv(stipend, 1),
    payback, net: earnMba - earnNo, earnNo, earnMba, mbaEnd: post[H - 1], noEnd: noMba[T - 1],
    postTakeHome: net(basis.value), noTakeHome3: net(noMba[2]),
  };
}

export function money(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  const a = Math.abs(v), s = v < 0 ? "−" : "";
  return a >= 1e7 ? `${s}₹${(a / 1e7).toFixed(2)} Cr` : `${s}₹${(a / 1e5).toFixed(1)} L`;
}
