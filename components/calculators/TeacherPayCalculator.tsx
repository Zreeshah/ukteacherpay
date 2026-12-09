"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  allRegions,
  availableScales,
  labelForScale,
  pointsForScale,
  regionLabel,
  resolvePayPointId,
  resolvePayScaleId,
  type Region,
  type ScaleId,
} from "@/data/teacher-pay-scales";
import { studentLoanPlans, teacherPensionConfigs, type StudentLoanPlan, type TaxRegime } from "@/data/tax-rates";
import { calculateTakeHome, type TakeHomeInput } from "@/lib/payroll";
import { projectTakeHome } from "@/lib/take-home-scenarios";
import { gbp, gbp2, pct } from "@/lib/format";
import PlannerCta from "@/components/PlannerCta";

const LOAN_PLANS: Exclude<StudentLoanPlan, "none">[] = [
  "plan1",
  "plan2",
  "plan4",
  "plan5",
];

export interface CalcPreset {
  region?: Region;
  scale?: ScaleId;
  point?: string;
  fraction?: number;
  lockScale?: boolean;
  lockRegion?: boolean;
}

export default function TeacherPayCalculator({
  preset = {},
}: {
  preset?: CalcPreset;
}) {
  const [region, setRegion] = useState<Region>(preset.region ?? "england");
  const [scale, setScale] = useState<ScaleId>(() => {
    const choices = availableScales(preset.region ?? "england");
    return preset.scale && choices.includes(preset.scale) ? preset.scale : "main";
  });
  const [pointId, setPointId] = useState<string>(preset.point ?? "");
  const [ftePercent, setFtePercent] = useState("100");
  const [tlr, setTlr] = useState("");
  const [sen, setSen] = useState("");
  const [inPension, setInPension] = useState(true);
  const [taxResidence, setTaxResidence] = useState<TaxRegime | "auto">("auto");
  const [loan, setLoan] = useState<StudentLoanPlan>("none");
  const [postgrad, setPostgrad] = useState(false);
  const [avc, setAvc] = useState("");
  const [comparisonSalary, setComparisonSalary] = useState("");
  const [comparisonFtePercent, setComparisonFtePercent] = useState("100");
  const [annualBasePayChange, setAnnualBasePayChange] = useState("0");
  const [shareNotice, setShareNotice] = useState("");
  const hasLoadedShareState = useRef(false);

  const points = useMemo(() => pointsForScale(scale, region), [scale, region]);

  const active = useMemo(() => {
    const resolvedId = resolvePayPointId(scale, region, pointId);
    return points.find((p) => p.id === resolvedId) ?? points[0];
  }, [points, pointId, scale, region]);
  const activeId = active?.id;

  const isScotland = region === "scotland";
  const scotlandOrNi = isScotland || region === "northern-ireland";
  const pensionRegion = region === "scotland" || region === "northern-ireland" ? region : "england-wales";
  const pensionLabel = teacherPensionConfigs[pensionRegion].label;
  const regime = taxResidence === "auto" ? (region === "scotland" ? "scotland" : "ruk") : taxResidence;
  const interpolatedScale = scale === "lead-practitioner" && region !== "wales";

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const sharedRegion = params.get("region") as Region | null;
      const sharedScale = params.get("scale") as ScaleId | null;
      const nextRegion = sharedRegion && allRegions.includes(sharedRegion) && !preset.lockRegion ? sharedRegion : region;
      const available = availableScales(nextRegion);
      const requestedScale = sharedScale && !preset.lockScale ? sharedScale : scale;
      const resolvedScale = resolvePayScaleId(requestedScale, nextRegion);
      const nextScale = available.includes(resolvedScale) ? resolvedScale : "main";
      const sharedPoint = params.get("point");
      if (nextRegion !== region) setRegion(nextRegion);
      if (nextScale !== scale) setScale(nextScale);
      if (sharedPoint && resolvedScale === nextScale) {
        const resolvedId = resolvePayPointId(nextScale, nextRegion, sharedPoint);
        if (pointsForScale(nextScale, nextRegion).some((point) => point.id === resolvedId)) setPointId(resolvedId);
      }
      const fields: Array<[string, (value: string) => void]> = [
        ["fte", setFtePercent], ["tlr", setTlr], ["sen", setSen], ["avc", setAvc],
        ["compareSalary", setComparisonSalary], ["compareFte", setComparisonFtePercent], ["growth", setAnnualBasePayChange],
      ];
      fields.forEach(([name, setValue]) => {
        const value = params.get(name);
        if (value !== null) setValue(value);
      });
      const sharedTax = params.get("tax");
      if (sharedTax === "scotland" || sharedTax === "ruk") setTaxResidence(sharedTax);
      const sharedLoan = params.get("loan") as StudentLoanPlan | null;
      if (sharedLoan && (sharedLoan === "none" || LOAN_PLANS.includes(sharedLoan as Exclude<StudentLoanPlan, "none">))) setLoan(sharedLoan);
      if (params.has("pension")) setInPension(params.get("pension") !== "false");
      if (params.has("postgrad")) setPostgrad(params.get("postgrad") === "true");
      hasLoadedShareState.current = true;
    }, 0);
    return () => window.clearTimeout(timeout);
  // This only restores a link once; subsequent changes update it below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hasLoadedShareState.current) return;
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams();
      params.set("region", region);
      params.set("scale", scale);
      if (activeId !== undefined) params.set("point", activeId);
      params.set("fte", ftePercent);
      if (!isScotland && tlr) params.set("tlr", tlr);
      if (!isScotland && sen) params.set("sen", sen);
      if (avc) params.set("avc", avc);
      params.set("pension", String(inPension));
      if (taxResidence !== "auto") params.set("tax", taxResidence);
      params.set("loan", loan);
      params.set("postgrad", String(postgrad));
      if (comparisonSalary) params.set("compareSalary", comparisonSalary);
      if (comparisonFtePercent !== "100") params.set("compareFte", comparisonFtePercent);
      if (annualBasePayChange !== "0") params.set("growth", annualBasePayChange);
      window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}${window.location.hash}`);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [region, scale, activeId, ftePercent, isScotland, tlr, sen, avc, inPension, taxResidence, loan, postgrad, comparisonSalary, comparisonFtePercent, annualBasePayChange]);

  const calculatorInput = useMemo<TakeHomeInput | null>(() => {
    if (!active) return null;
    return {
      fteSalary: active.salary,
      fraction: Math.max(0, Math.min(150, Number(ftePercent) || 0)) / 100,
      allowances: isScotland ? 0 : Number(sen) || 0,
      tlr: isScotland ? 0 : Number(tlr) || 0,
      regime,
      pensionRegion,
      inPension,
      studentLoan: loan,
      postgradLoan: postgrad,
      avcAnnual: (Number(avc) || 0) * 12,
    };
  }, [active, ftePercent, isScotland, tlr, sen, regime, pensionRegion, inPension, loan, postgrad, avc]);

  const result = useMemo(() => calculatorInput && calculateTakeHome(calculatorInput), [calculatorInput]);
  const comparison = useMemo(() => {
    if (!calculatorInput || !(Number(comparisonSalary) > 0)) return null;
    return calculateTakeHome({
      ...calculatorInput,
      fteSalary: Number(comparisonSalary),
      fraction: Math.max(0, Math.min(150, Number(comparisonFtePercent) || 0)) / 100,
    });
  }, [calculatorInput, comparisonSalary, comparisonFtePercent]);
  const projection = useMemo(() => {
    if (!calculatorInput) return [];
    return projectTakeHome(calculatorInput, (Number(annualBasePayChange) || 0) / 100);
  }, [calculatorInput, annualBasePayChange]);

  async function copyShareLink() {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(window.location.href);
      setShareNotice("Link copied");
    } catch {
      setShareNotice("Copy the link from your browser address bar");
    }
  }

  if (!active || !result) {
    return (
      <div className="card p-6">
        <p className="text-sm text-ink/70">
          {labelForScale(scale, region)} is not published for {regionLabel[region]}. Choose
          another scale or region.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {availableScales(region).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScale(s)}
              className="rounded-lg border border-ink/15 px-3 py-1.5 text-sm hover:border-accent-strong"
            >
              {labelForScale(s, region)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const rows: { label: string; annual: number; monthly: number; strong?: boolean; deduct?: boolean }[] = [
    { label: "Gross salary", annual: result.grossAnnual, monthly: result.grossAnnual / 12 },
    { label: `${pensionLabel} (${pct(result.pensionRate, 2)})`, annual: result.pensionContribution, monthly: result.pensionContribution / 12, deduct: true },
  ];
  if (result.avc > 0) {
    rows.push({ label: "AVC contributions", annual: result.avc, monthly: result.avc / 12, deduct: true });
  }
  rows.push(
    { label: "Income tax", annual: result.incomeTax, monthly: result.incomeTax / 12, deduct: true },
    { label: "National Insurance", annual: result.nationalInsurance, monthly: result.nationalInsurance / 12, deduct: true },
  );
  if (result.studentLoanRepayment > 0) {
    rows.push({ label: "Student loan", annual: result.studentLoanRepayment, monthly: result.studentLoanRepayment / 12, deduct: true });
  }
  if (result.postgradRepayment > 0) {
    rows.push({ label: "Postgraduate loan", annual: result.postgradRepayment, monthly: result.postgradRepayment / 12, deduct: true });
  }
  rows.push({ label: "Take-home pay", annual: result.netAnnual, monthly: result.netMonthly, strong: true });

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* ---------- Inputs ---------- */}
      <form className="card p-5" onSubmit={(e) => e.preventDefault()}>
        <h2 className="text-lg font-semibold">Your details</h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="tp-region">Employment region</label>
            <select
              id="tp-region"
              className="field-input"
              value={region}
              disabled={preset.lockRegion}
              onChange={(e) => {
                const next = e.target.value as Region;
                setRegion(next);
                const resolvedScale = resolvePayScaleId(scale, next);
                const nextScale = availableScales(next).includes(resolvedScale) ? resolvedScale : "main";
                setScale(nextScale);
                const first = pointsForScale(nextScale, next)[0];
                if (first) setPointId(first.id);
              }}
            >
              {allRegions.map((r) => (
                <option key={r} value={r}>{regionLabel[r]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="tp-scale">Pay scale</label>
            <select
              id="tp-scale"
              className="field-input"
              value={scale}
              disabled={preset.lockScale}
              onChange={(e) => {
                const next = e.target.value as ScaleId;
                setScale(next);
                const first = pointsForScale(next, region)[0];
                if (first) setPointId(first.id);
              }}
            >
              {availableScales(region).map((s) => (
                <option key={s} value={s}>{labelForScale(s, region)}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="tp-point">{scale === "lead-practitioner" && region !== "wales" ? "Salary example" : "Pay point"}</label>
            <select
              id="tp-point"
              className="field-input"
              value={active.id}
              onChange={(e) => setPointId(e.target.value)}
            >
              {points.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} — {gbp(p.salary)}
                </option>
              ))}
            </select>
            {scale === "lead-practitioner" && region !== "wales" && (
              <p className="mt-1 text-xs text-ink/55">England publishes the range, not national LP points. Check your school’s offer for the actual salary.</p>
            )}
          </div>

          <div>
            <label className="field-label" htmlFor="tp-fte">
              Employment (% FTE)
            </label>
            <input
              id="tp-fte"
              className="field-input"
              inputMode="decimal"
              value={ftePercent}
              onChange={(e) => setFtePercent(e.target.value)}
            />
            <p className="mt-1 text-xs text-ink/55">
              0.6 FTE = 60. Three days a week is usually 0.6. Your pension tier uses this actual pay, not the full-time point.
            </p>
          </div>

          {!isScotland && (
            <>
              <div>
                <label className="field-label" htmlFor="tp-tlr">{region === "northern-ireland" ? "Teaching allowance actually awarded (£/yr)" : "TLR payment actually awarded (£/yr)"}</label>
                <input
                  id="tp-tlr"
                  className="field-input"
                  inputMode="decimal"
                  placeholder="e.g. 3651"
                  value={tlr}
                  onChange={(e) => setTlr(e.target.value)}
                />
                <p className="mt-1 text-xs text-ink/55">
                  {region === "england" || region === "fringe" || region === "outer-london" || region === "inner-london"
                    ? "For England TLR1/2, enter the payment awarded for your responsibility share. From 1 September 2026, it is not automatically pro-rated by FTE."
                    : "Enter the annual payment actually awarded by your employer."
                  }
                </p>
              </div>

              <div>
                <label className="field-label" htmlFor="tp-sen">SEN allowance (£/yr)</label>
                <input
                  id="tp-sen"
                  className="field-input"
                  inputMode="decimal"
                  placeholder="e.g. 2885"
                  value={sen}
                  onChange={(e) => setSen(e.target.value)}
                />
              </div>
            </>
          )}

          <div>
            <label className="field-label" htmlFor="tp-loan">Student loan plan</label>
            <select
              id="tp-loan"
              className="field-input"
              value={loan}
              onChange={(e) => setLoan(e.target.value as StudentLoanPlan)}
            >
              <option value="none">No student loan</option>
              {LOAN_PLANS.map((p) => (
                <option key={p} value={p}>
                  {studentLoanPlans[p].label} — over {gbp(studentLoanPlans[p].threshold)}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-ink/55">Repayment uses gross pay. Teachers’ Pensions net-pay contributions do not reduce it.</p>
          </div>

          <div>
            <label className="field-label" htmlFor="tp-avc">Monthly AVC (£)</label>
            <input
              id="tp-avc"
              className="field-input"
              inputMode="decimal"
              placeholder="0"
              value={avc}
              onChange={(e) => setAvc(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="tp-compare-salary">Compare FTE salary (£/yr)</label>
            <input id="tp-compare-salary" className="field-input" inputMode="decimal" placeholder="Optional" value={comparisonSalary} onChange={(e) => setComparisonSalary(e.target.value)} />
          </div>

          <div>
            <label className="field-label" htmlFor="tp-compare-fte">Compare employment (% FTE)</label>
            <input id="tp-compare-fte" className="field-input" inputMode="decimal" value={comparisonFtePercent} onChange={(e) => setComparisonFtePercent(e.target.value)} />
          </div>

          <div>
            <label className="field-label" htmlFor="tp-growth">3-year base-pay change (%/yr)</label>
            <input id="tp-growth" className="field-input" inputMode="decimal" value={annualBasePayChange} onChange={(e) => setAnnualBasePayChange(e.target.value)} />
            <p className="mt-1 text-xs text-ink/55">Your assumption, not a published pay award.</p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5 border-t border-ink/10 pt-4">
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-indigo-700"
              checked={inPension}
              onChange={(e) => setInPension(e.target.checked)}
            />
            In the {pensionLabel}
          </label>
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-indigo-700"
              checked={postgrad}
              onChange={(e) => setPostgrad(e.target.checked)}
            />
            Also repaying a Postgraduate Loan
          </label>
        </div>

        <div className="mt-4">
          <label className="field-label" htmlFor="tp-tax">Income tax rates</label>
          <select id="tp-tax" className="field-input" value={taxResidence}
            onChange={(e) => setTaxResidence(e.target.value as TaxRegime | "auto")}>
            <option value="auto">Assume you live in your employment region</option>
            <option value="scotland">Scotland</option>
            <option value="ruk">England, Wales or Northern Ireland</option>
          </select>
          <p className="mt-1 text-xs text-ink/55">If you live and teach in different parts of the UK, choose where you live for income tax. Pension rates follow the scheme for your employment region.</p>
        </div>

        {scotlandOrNi && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-ink/75">
            {region === "scotland"
              ? "Scotland uses SNCT pay scales and Scottish Teachers’ Pension Scheme rates. Separate Scottish allowances are not included."
              : "Northern Ireland uses the grant-aided school scales effective 1 September 2025 (DE Circular 2026/07) and its own Teachers’ Pension Scheme rates."}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-4">
          <button type="button" onClick={copyShareLink} className="rounded-lg border border-ink/15 px-3 py-2 text-sm font-medium hover:border-accent-strong">
            Copy share link
          </button>
          {shareNotice && <span className="text-xs text-ink/60" role="status">{shareNotice}</span>}
        </div>

        {interpolatedScale && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-ink/75">
            The STPCD publishes the first and last points of this range. The
            individual points in between are evenly interpolated and are
            indicative only — your school sets its own individual school range
            within the spine, so check your pay policy or payslip for the exact
            figure. Enter it as a custom salary if it differs.
          </p>
        )}
      </form>

      {/* ---------- Results ---------- */}
      <div className="space-y-4">
        <div className="card number-box bg-ink p-6 text-white">
          <p className="text-sm text-white/70">Estimated take-home pay</p>
          <p className="safe-number mt-1 font-bold tabular text-accent">
            {gbp(result.netMonthly)}
          </p>
          <p className="mt-1 text-sm text-white/70">
            per month · {gbp(result.netAnnual)} a year ·{" "}
            {gbp(result.netWeekly)} a week
          </p>
          <p className="mt-2 text-xs text-white/60">
            Based on {gbp(result.grossAnnual)} gross pay and {gbp(result.pensionableEarnings)} pensionable earnings for this employment.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 text-sm">
            <div>
              <p className="text-white/60">Gross</p>
              <p className="font-semibold tabular">{gbp(result.grossAnnual)}</p>
            </div>
            <div>
              <p className="text-white/60">Total deductions</p>
              <p className="font-semibold tabular">
                {gbp(result.totalDeductions)} ({pct(result.effectiveTaxRate, 0)})
              </p>
            </div>
          </div>
        </div>

        <PlannerCta variant="result" />

        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-paper text-left">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Component</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Annual</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Monthly</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {rows.map((row) => (
                  <tr key={row.label} className={row.strong ? "bg-accent-strong/5" : ""}>
                    <td className={`px-4 py-2.5 ${row.strong ? "font-semibold" : "text-ink/80"}`}>
                      {row.label}
                    </td>
                    <td className={`px-4 py-2.5 text-right tabular ${row.strong ? "font-semibold" : ""}`}>
                      {row.deduct ? "−" : ""}{gbp2(row.annual)}
                    </td>
                    <td className={`px-4 py-2.5 text-right tabular ${row.strong ? "font-semibold" : ""}`}>
                      {row.deduct ? "−" : ""}{gbp2(row.monthly)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {result.taxBands.length > 0 && (
          <div className="card p-5">
            <h3 className="text-sm font-semibold">How your income tax is worked out</h3>
            <ul className="mt-2 space-y-1 text-sm text-ink/75">
              <li>
                Personal allowance: {gbp(result.personalAllowance)}
                {result.personalAllowance === 0 && " (fully tapered away)"}
              </li>
              {result.taxBands.map((b) => (
                <li key={b.label}>
                  {b.label} at {pct(b.rate, 0)} on {gbp(b.amount)} ={" "}
                  {gbp2(b.tax)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {comparison && (
          <div className="card p-5">
            <h3 className="text-sm font-semibold">Scenario comparison</h3>
            <p className="mt-2 text-sm text-ink/75">
              At {gbp(Number(comparisonSalary))} FTE salary and {comparisonFtePercent}% FTE, estimated take-home is <strong>{gbp(comparison.netMonthly)} a month</strong>.
              That is <strong>{comparison.netMonthly >= result.netMonthly ? "+" : "−"}{gbp(Math.abs(comparison.netMonthly - result.netMonthly))}</strong> a month versus your current scenario.
            </p>
          </div>
        )}

        <div className="card overflow-hidden">
          <div className="p-5 pb-0">
            <h3 className="text-sm font-semibold">Three-year planning scenario</h3>
            <p className="mt-1 text-sm text-ink/75">
              This applies your {annualBasePayChange || "0"}% annual base-pay assumption. It keeps 2026/27 tax, loan and pension rules in place, so it is a comparison tool, not a forecast.
            </p>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-paper text-left">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Scenario</th>
                  <th className="px-4 py-2.5 text-right font-semibold">FTE salary</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Monthly take-home</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                <tr>
                  <td className="px-4 py-2.5 text-ink/80">Today</td>
                  <td className="px-4 py-2.5 text-right tabular">{gbp(active.salary)}</td>
                  <td className="px-4 py-2.5 text-right tabular font-semibold">{gbp(result.netMonthly)}</td>
                </tr>
                {projection.map((item) => (
                  <tr key={item.year}>
                    <td className="px-4 py-2.5 text-ink/80">Year {item.year}</td>
                    <td className="px-4 py-2.5 text-right tabular">{gbp(item.fteSalary)}</td>
                    <td className="px-4 py-2.5 text-right tabular font-semibold">{gbp(item.result.netMonthly)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {inPension && (
          <div className="card p-5">
            <h3 className="text-sm font-semibold">Pension picture</h3>
            <p className="mt-2 text-sm text-ink/75">
              You pay {gbp(result.pensionContribution)} a year at the{" "}
              {pct(result.pensionRate, 2)} tier. Your employer adds{" "}
              <strong>{gbp(result.employerPension)}</strong> at {pct(result.employerPensionRate, 2)}, so the
              total going into your pension is{" "}
              <strong>
                {gbp(result.pensionContribution + result.employerPension)}
              </strong>{" "}
              a year.
            </p>
            <p className="mt-2 text-sm text-ink/75">
              This year you build roughly{" "}
              <strong>{gbp(result.pensionableEarnings / 57)}</strong> of
              guaranteed annual pension (1/57th of pensionable pay).
            </p>
          </div>
        )}

        <p className="text-xs text-ink/55">
          Estimate only. Assumes the standard Personal Allowance (subject to taper), no other taxable
          income and the net-pay pension arrangement most schools use. Your
          payslip is the authority.
        </p>
      </div>
    </div>
  );
}
