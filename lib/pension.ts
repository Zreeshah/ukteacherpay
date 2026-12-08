import { tpsScheme } from "@/data/tax-rates";
import { tpsRate } from "@/lib/payroll";

export const TPS_COMMUTATION_FACTOR = 12;
export const STANDARD_LUMP_SUM_ALLOWANCE = 268_275;

/**
 * Estimate the cash that can be taken tax-free. The scheme limit is 25% of
 * 20 times the residual pension plus automatic and exchanged cash. Solving
 * for extra cash gives (60 × pension − 9 × automatic cash) / 14.
 * Use pensions and automatic cash payable at the selected retirement date,
 * after any applicable actuarial reductions.
 */
export function calculatePensionCommutation({
  annualPension,
  automaticLumpSum = 0,
  fraction = 1,
  availableLumpSumAllowance = STANDARD_LUMP_SUM_ALLOWANCE,
}: {
  annualPension: number;
  automaticLumpSum?: number;
  fraction?: number;
  availableLumpSumAllowance?: number;
}) {
  const pension = Math.max(0, annualPension);
  const automatic = Math.max(0, automaticLumpSum);
  const allowance = Math.max(0, availableLumpSumAllowance);
  const maxExtra = Math.max(0, Math.min(
    (60 * pension - 9 * automatic) / 14,
    allowance - automatic,
  ));
  const extraCash = maxExtra * Math.max(0, Math.min(1, fraction));
  const pensionGivenUp = extraCash / TPS_COMMUTATION_FACTOR;
  return {
    maxExtra,
    extraCash,
    pensionGivenUp,
    residualPension: pension - pensionGivenUp,
    totalCash: automatic + extraCash,
    taxFreeCash: Math.min(allowance, automatic + extraCash),
  };
}

export interface CareInput {
  currentSalary: number;
  yearsToRetirement: number;
  /** Already-accrued CARE pension (annual amount) */
  accruedPension?: number;
  /** Assumed annual salary growth */
  salaryGrowth?: number;
  /** Assumed CPI used for in-service revaluation */
  cpi?: number;
  /** Average part-time fraction over the remaining career */
  fraction?: number;
}

export interface CareResult {
  accrualRate: number;
  projectedPension: number;
  accruedStart: number;
  earnedFromNow: number;
  totalContributions: number;
  employerContributions: number;
  maxLumpSum: number;
  reducedPensionWithMaxLumpSum: number;
  yearlyRows: {
    year: number;
    salary: number;
    accrued: number;
    memberContribution: number;
  }[];
}

/**
 * Career Average Revalued Earnings (CARE) projection.
 * Each year you build 1/57th of that year's pensionable pay.
 * Accrued benefits are revalued each year by CPI + 1.6% while you are active.
 */
export function projectCarePension(input: CareInput): CareResult {
  const salaryGrowth = input.salaryGrowth ?? 0.02;
  const cpi = input.cpi ?? 0.02;
  const fraction = input.fraction ?? 1;
  const years = Math.max(0, Math.round(input.yearsToRetirement));
  const revaluation = cpi + tpsScheme.activeRevaluation;

  let accrued = input.accruedPension ?? 0;
  let salary = input.currentSalary;
  let totalContributions = 0;
  let employerContributions = 0;
  const yearlyRows: CareResult["yearlyRows"] = [];

  for (let y = 1; y <= years; y++) {
    const pensionablePay = salary * fraction;
    const earned = pensionablePay * tpsScheme.accrualRate;
    // Revalue the existing pot, then add this year's slice.
    accrued = accrued * (1 + revaluation) + earned;

    const memberRate = tpsRate(pensionablePay);
    const memberContribution = pensionablePay * memberRate;
    totalContributions += memberContribution;
    employerContributions += pensionablePay * tpsScheme.employerContribution;

    yearlyRows.push({
      year: y,
      salary: pensionablePay,
      accrued,
      memberContribution,
    });

    salary = salary * (1 + salaryGrowth);
  }

  const lump = calculatePensionCommutation({ annualPension: accrued });

  return {
    accrualRate: tpsScheme.accrualRate,
    projectedPension: accrued,
    accruedStart: input.accruedPension ?? 0,
    earnedFromNow: accrued - (input.accruedPension ?? 0),
    totalContributions,
    employerContributions,
    maxLumpSum: lump.taxFreeCash,
    reducedPensionWithMaxLumpSum: lump.residualPension,
    yearlyRows,
  };
}

/**
 * Actuarial reduction for taking benefits before Normal Pension Age.
 * These are indicative factors — the scheme publishes exact factors.
 */
export const earlyRetirementFactors: Record<number, number> = {
  0: 1,
  1: 0.95,
  2: 0.9,
  3: 0.855,
  4: 0.813,
  5: 0.773,
  6: 0.736,
  7: 0.701,
  8: 0.668,
  9: 0.637,
  10: 0.608,
};

export function earlyRetirementFactor(yearsEarly: number): number {
  const y = Math.max(0, Math.min(10, Math.round(yearsEarly)));
  return earlyRetirementFactors[y] ?? 0.608;
}

/** Statutory weekly limits for dismissals on or after 6 April 2026 (2026/27). */
export const STAT_REDUNDANCY_WEEKLY_CAPS = {
  "great-britain": 751,
  "northern-ireland": 783,
} as const;

export type RedundancyJurisdiction = keyof typeof STAT_REDUNDANCY_WEEKLY_CAPS;

export interface RedundancyInput {
  age: number;
  yearsService: number;
  weeklyPay: number;
  jurisdiction?: RedundancyJurisdiction;
  applyWeeklyCap?: boolean;
  applyServiceCap?: boolean;
}

export function statutoryRedundancy(input: RedundancyInput) {
  const age = Number.isFinite(input.age) ? Math.max(0, Math.floor(input.age)) : 0;
  const weeklyPay = Number.isFinite(input.weeklyPay) ? Math.max(0, input.weeklyPay) : 0;
  const yearsService = Number.isFinite(input.yearsService) ? Math.max(0, Math.floor(input.yearsService)) : 0;
  const weeklyCap = STAT_REDUNDANCY_WEEKLY_CAPS[input.jurisdiction ?? "great-britain"];
  const rate = input.applyWeeklyCap === false ? weeklyPay : Math.min(weeklyPay, weeklyCap);
  const service = Math.min(input.applyServiceCap === false ? age : 20, age, yearsService);
  // Work backwards from the last full year of service.
  const over41Years = Math.max(0, Math.min(service, age - 41));
  const years22Plus = Math.max(0, Math.min(service, age - 22));
  const over41 = over41Years * 1.5;
  const mid = years22Plus - over41Years;
  const under22 = (service - years22Plus) * 0.5;
  const weeks = under22 + mid + over41;
  return {
    weeks, under22, mid, over41,
    rate,
    total: weeks * rate,
    serviceCounted: service,
  };
}
