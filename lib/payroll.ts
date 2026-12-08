import {
  employeeNi,
  incomeTax,
  rukBands,
  scotlandBands,
  studentLoanPlans,
  teacherPensionConfigs,
  type TeacherPensionRegion,
  type Band,
  type StudentLoanPlan,
  type TaxRegime,
} from "@/data/tax-rates";

export interface TakeHomeInput {
  /** Full-time equivalent annual salary (the pay-scale figure) */
  fteSalary: number;
  /** Part-time fraction, 1 = full time, 0.6 = three days a week */
  fraction?: number;
  /** Other allowances paid on top (such as SEN). Pro-rated with the fraction. */
  allowances?: number;
  /** Annual TLR payment actually awarded for the teacher's responsibility share. */
  tlr?: number;
  regime?: TaxRegime;
  /** Pension scheme is based on employment, independently of tax residence. */
  pensionRegion?: TeacherPensionRegion;
  /** Whether the member is in the Teachers' Pension Scheme */
  inPension?: boolean;
  studentLoan?: StudentLoanPlan;
  /** Additional postgraduate loan alongside an undergraduate plan */
  postgradLoan?: boolean;
  /** Extra voluntary contributions (AVC) as an annual amount */
  avcAnnual?: number;
}

export interface BandBreakdown {
  label: string;
  rate: number;
  amount: number;
  tax: number;
}

export interface TakeHomeResult {
  fteSalary: number;
  fraction: number;
  grossAnnual: number;
  pensionableEarnings: number;
  pensionRate: number;
  pensionContribution: number;
  avc: number;
  taxableIncome: number;
  personalAllowance: number;
  incomeTax: number;
  taxBands: BandBreakdown[];
  nationalInsurance: number;
  studentLoanRepayment: number;
  postgradRepayment: number;
  totalDeductions: number;
  netAnnual: number;
  netMonthly: number;
  netWeekly: number;
  grossMonthly: number;
  effectiveTaxRate: number;
  employerPension: number;
  employerPensionRate: number;
}

/** TPS tier is set by annual salary rate for the eligible employment. */
export function tpsRate(annualSalaryRate: number, pensionRegion: TeacherPensionRegion = "england-wales"): number {
  const { tiers } = teacherPensionConfigs[pensionRegion];
  for (const tier of tiers) {
    if (tier.upTo === null || annualSalaryRate <= tier.upTo) return tier.rate;
  }
  return tiers[tiers.length - 1].rate;
}

export function personalAllowanceFor(grossAnnual: number): number {
  const { personalAllowance, taperThreshold } = incomeTax;
  if (grossAnnual <= taperThreshold) return personalAllowance;
  const reduction = Math.floor((grossAnnual - taperThreshold) / 2);
  return Math.max(0, personalAllowance - reduction);
}

function taxFromBands(taxable: number, bands: Band[]): BandBreakdown[] {
  const out: BandBreakdown[] = [];
  let remaining = taxable;
  let lower = 0;
  for (const band of bands) {
    if (remaining <= 0) break;
    const cap = band.upTo === null ? Infinity : band.upTo;
    const width = cap - lower;
    const amount = Math.max(0, Math.min(remaining, width));
    if (amount > 0) {
      out.push({
        label: band.label,
        rate: band.rate,
        amount,
        tax: amount * band.rate,
      });
      remaining -= amount;
    }
    lower = cap;
  }
  return out;
}

export function calculateNi(grossAnnual: number): number {
  const { mainRate, additionalRate, primaryThreshold, upperEarningsLimit } =
    employeeNi;
  if (grossAnnual <= primaryThreshold) return 0;
  const mainBand =
    Math.min(grossAnnual, upperEarningsLimit) - primaryThreshold;
  const upperBand = Math.max(0, grossAnnual - upperEarningsLimit);
  return mainBand * mainRate + upperBand * additionalRate;
}

export function studentLoanFor(
  grossAnnual: number,
  plan: StudentLoanPlan,
): number {
  if (plan === "none") return 0;
  const cfg = studentLoanPlans[plan];
  if (!cfg) return 0;
  return Math.max(0, (grossAnnual - cfg.threshold) * cfg.rate);
}

export function calculateTakeHome(input: TakeHomeInput): TakeHomeResult {
  const fraction = input.fraction ?? 1;
  const fteSalary = Math.max(0, input.fteSalary);
  const allowances = Math.max(0, input.allowances ?? 0);
  const tlr = Math.max(0, input.tlr ?? 0);
  const regime = input.regime ?? "ruk";
  const inPension = input.inPension ?? true;
  const pensionRegion = input.pensionRegion ?? "england-wales";
  const employerPensionRate = inPension ? teacherPensionConfigs[pensionRegion].employerContribution : 0;
  const avc = Math.max(0, input.avcAnnual ?? 0);

  // Salary and other allowances are pro-rated. TLR is the actual award and
  // follows the teacher's share of responsibility, not their FTE fraction.
  const grossAnnual = (fteSalary + allowances) * fraction + tlr;

  const pensionableEarnings = grossAnnual;
  // TPS tiers use the actual annual salary rate for this eligible employment,
  // not its full-time equivalent salary.
  const rate = inPension ? tpsRate(pensionableEarnings, pensionRegion) : 0;
  const pensionContribution = pensionableEarnings * rate;

  // Pension and AVC come out before income tax but after NI is assessed.
  const taxableGross = Math.max(0, grossAnnual - pensionContribution - avc);
  const allowance = personalAllowanceFor(taxableGross);
  const taxableIncome = Math.max(0, taxableGross - allowance);
  const bands = regime === "scotland" ? scotlandBands : rukBands;
  const taxBands = taxFromBands(taxableIncome, bands);
  const incomeTaxDue = taxBands.reduce((sum, b) => sum + b.tax, 0);

  // NI is calculated on gross pay before pension relief (TPS is not salary sacrifice).
  const ni = calculateNi(grossAnnual);

  const slPlan = input.studentLoan ?? "none";
  const studentLoanRepayment = studentLoanFor(grossAnnual, slPlan);
  const postgradRepayment = input.postgradLoan
    ? studentLoanFor(grossAnnual, "postgrad")
    : 0;

  const totalDeductions =
    pensionContribution +
    avc +
    incomeTaxDue +
    ni +
    studentLoanRepayment +
    postgradRepayment;
  const netAnnual = grossAnnual - totalDeductions;

  return {
    fteSalary,
    fraction,
    grossAnnual,
    pensionableEarnings,
    pensionRate: rate,
    pensionContribution,
    avc,
    taxableIncome,
    personalAllowance: allowance,
    incomeTax: incomeTaxDue,
    taxBands,
    nationalInsurance: ni,
    studentLoanRepayment,
    postgradRepayment,
    totalDeductions,
    netAnnual,
    netMonthly: netAnnual / 12,
    netWeekly: netAnnual / 52,
    grossMonthly: grossAnnual / 12,
    effectiveTaxRate: grossAnnual > 0 ? totalDeductions / grossAnnual : 0,
    employerPension: pensionableEarnings * employerPensionRate,
    employerPensionRate,
  };
}
