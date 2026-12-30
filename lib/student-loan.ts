import { studentLoanPlans, type StudentLoanPlan } from "@/data/tax-rates";

type Plan = Exclude<StudentLoanPlan, "none">;

// HMRC software specification §3: truncate period threshold to pennies,
// then truncate each separate loan deduction to whole pounds.
export function monthlyLoanDeduction(monthlyPay: number, plan: Plan): number {
  const { threshold, rate } = studentLoanPlans[plan];
  const payPence = Math.round(monthlyPay * 100);
  const thresholdPence = Math.floor(threshold * 100 / 12);
  const percent = Math.round(rate * 100);
  return Math.floor(Math.max(0, payPence - thresholdPence) * percent / 10000);
}

export function estimateMonthlyStudentLoans(annualSalary: number, plan: Plan, hasPg: boolean) {
  const monthlyPay = Math.round(annualSalary * 100 / 12) / 100;
  const primaryMonthly = monthlyLoanDeduction(monthlyPay, plan);
  const includesAdditionalPg = plan !== "postgrad" && hasPg;
  const pgMonthly = includesAdditionalPg ? monthlyLoanDeduction(monthlyPay, "postgrad") : 0;
  return { primaryMonthly, pgMonthly, includesAdditionalPg, total: primaryMonthly + pgMonthly };
}
