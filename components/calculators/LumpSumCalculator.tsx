"use client";

import { useMemo, useState } from "react";
import { gbp } from "@/lib/format";
import { calculatePensionCommutation, STANDARD_LUMP_SUM_ALLOWANCE, TPS_COMMUTATION_FACTOR } from "@/lib/pension";

export default function LumpSumCalculator() {
  const [pension, setPension] = useState("18000");
  const [hasAuto, setHasAuto] = useState(false);
  const [wanted, setWanted] = useState("50");
  const [automatic, setAutomatic] = useState("");
  const [available, setAvailable] = useState(String(STANDARD_LUMP_SUM_ALLOWANCE));

  const r = useMemo(() => {
    const p = Math.max(0, Number(pension) || 0);
    const autoLump = hasAuto ? (automatic.trim() === "" ? p * 3 : Math.max(0, Number(automatic) || 0)) : 0;
    const lump = calculatePensionCommutation({
      annualPension: p,
      automaticLumpSum: autoLump,
      fraction: (Number(wanted) || 0) / 100,
      availableLumpSumAllowance: available.trim() === "" ? STANDARD_LUMP_SUM_ALLOWANCE : Number(available) || 0,
    });
    return { p, autoLump, ...lump };
  }, [pension, hasAuto, wanted, automatic, available]);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form className="card p-5" onSubmit={(e) => e.preventDefault()}>
        <h2 className="text-lg font-semibold">Your benefits</h2>
        <div className="mt-4 grid gap-4">
          <div>
            <label className="field-label" htmlFor="ls-pension">Annual pension before any lump sum (£)</label>
            <input id="ls-pension" className="field-input" inputMode="decimal" value={pension} onChange={(e) => setPension(e.target.value)} />
            <p className="mt-1 text-xs text-ink/55">Use your retirement estimate at the age you plan to claim, after any early-retirement reduction.</p>
          </div>
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-indigo-700" checked={hasAuto} onChange={(e) => setHasAuto(e.target.checked)} />
            <span>
              I have Final Salary service with a Normal Pension Age of 60
              <span className="block text-xs text-ink/55">Uses 3x the entered pension by default. For mixed benefits, enter your automatic lump sum from the scheme quote.</span>
            </span>
          </label>
          {hasAuto && (
            <div>
              <label className="field-label" htmlFor="ls-auto">Automatic lump sum from your scheme quote (£)</label>
              <input id="ls-auto" className="field-input" inputMode="decimal" placeholder={String((Number(pension) || 0) * 3)} value={automatic} onChange={(e) => setAutomatic(e.target.value)} />
            </div>
          )}
          <div>
            <label className="field-label" htmlFor="ls-allowance">Remaining lump sum allowance (£)</label>
            <input id="ls-allowance" className="field-input" inputMode="decimal" value={available} onChange={(e) => setAvailable(e.target.value)} />
            <p className="mt-1 text-xs text-ink/55">The standard allowance is £268,275 across pensions. Enter your remaining amount if you have already used some or have a protected allowance.</p>
          </div>
          <div>
            <label className="field-label" htmlFor="ls-want">
              How much of the maximum extra cash do you want? ({wanted}%)
            </label>
            <input id="ls-want" type="range" min={0} max={100} step={5} className="mt-2 w-full accent-indigo-700" value={wanted} onChange={(e) => setWanted(e.target.value)} />
          </div>
        </div>
      </form>

      <div className="space-y-4">
        <div className="card number-box bg-ink p-6 text-white">
          <p className="text-sm text-white/70">Tax-free lump sum</p>
          <p className="safe-number-md mt-1 font-bold tabular text-accent">{gbp(r.taxFreeCash)}</p>
          <p className="mt-1 text-sm text-white/70">
            leaving {gbp(r.residualPension)} a year of pension
          </p>
          {r.totalCash > r.taxFreeCash && (
            <p className="mt-2 text-sm text-white/70">
              {gbp(r.totalCash - r.taxFreeCash)} of automatic cash is above the entered tax-free allowance.
            </p>
          )}
        </div>

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-ink/10">
              <tr><td className="px-4 py-2.5 text-ink/80">Starting pension</td><td className="px-4 py-2.5 text-right tabular">{gbp(r.p)}</td></tr>
              {hasAuto && <tr><td className="px-4 py-2.5 text-ink/80">Automatic lump sum</td><td className="px-4 py-2.5 text-right tabular">{gbp(r.autoLump)}</td></tr>}
              <tr><td className="px-4 py-2.5 text-ink/80">Extra cash taken by commutation</td><td className="px-4 py-2.5 text-right tabular">{gbp(r.extraCash)}</td></tr>
              <tr><td className="px-4 py-2.5 text-ink/80">Pension given up</td><td className="px-4 py-2.5 text-right tabular">−{gbp(r.pensionGivenUp)}/yr</td></tr>
              <tr className="bg-accent-strong/5"><td className="px-4 py-2.5 font-semibold">Pension you keep</td><td className="px-4 py-2.5 text-right font-semibold tabular">{gbp(r.residualPension)}/yr</td></tr>
            </tbody>
          </table>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold">Is it worth it?</h3>
          {r.pensionGivenUp > 0 ? (
            <p className="mt-2 text-sm text-ink/75">
              You are giving up {gbp(r.pensionGivenUp)} a year for {gbp(r.extraCash)} today.
              Ignoring inflation and tax, you would need about{" "}
              <strong>{TPS_COMMUTATION_FACTOR} years</strong> of retirement to
              receive that money back through the higher pension. Inflation and
              tax change the comparison.
            </p>
          ) : (
            <p className="mt-2 text-sm text-ink/75">
              You are taking no extra cash, so your full {gbp(r.p)} a year of
              inflation-linked pension stays intact.
            </p>
          )}
        </div>
        <p className="text-xs text-ink/55">
          This illustration uses the 12:1 exchange rate, the scheme limit and
          the remaining lump sum allowance you enter. Check your scheme quote
          for the definitive figures. Not financial advice.
        </p>
      </div>
    </div>
  );
}
