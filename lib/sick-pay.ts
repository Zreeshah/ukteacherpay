import { teacherPaySources } from "@/data/teacher-pay-source-ledger";

// Full qualifying week for an eligible employee under 2026/27 rules.
// Not a determination of eligibility, qualifying days or transitional cases.
export function weeklySsp2026(averageWeeklyEarnings: number): number {
  const { weeklyMaximum, earningsFraction } = teacherPaySources.statutorySickPay2026;
  return Math.min(weeklyMaximum, Math.max(0, averageWeeklyEarnings) * earningsFraction);
}

// Illustration while occupational half pay and SSP overlap under Burgundy Book.
// Ordinary pay is the actual contractual weekly salary, not full-time equivalent.
export function burgundyHalfPayWithSsp(ordinaryWeeklyPay: number, averageWeeklyEarnings: number): number {
  return Math.min(ordinaryWeeklyPay, ordinaryWeeklyPay / 2 + weeklySsp2026(averageWeeklyEarnings));
}
