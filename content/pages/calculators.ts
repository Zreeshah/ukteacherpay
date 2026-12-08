import { mainRange, upperRange } from "@/data/teacher-pay-scales";
import { studentLoanPlans, type StudentLoanPlan } from "@/data/tax-rates";
import { calculateTakeHome, studentLoanFor } from "@/lib/payroll";
import { teacherPaySources } from "@/data/teacher-pay-source-ledger";
import type { PageContent } from "../types";

const UPDATED = "2026-10-19";
const gbp = (amount: number, digits = 0) => `£${amount.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const loanPlans: Exclude<StudentLoanPlan, "none">[] = ["plan1", "plan2", "plan4", "plan5", "postgrad"];
const loanThresholdRows = loanPlans.map((plan) => [
  studentLoanPlans[plan].label,
  gbp(studentLoanPlans[plan].threshold),
  `${studentLoanPlans[plan].rate * 100}%`,
]);
const m1Salary = mainRange.england[0];
const m1TakeHome = calculateTakeHome({ fteSalary: m1Salary });
const m4Salary = mainRange.england[3];
const partTimeM4 = (fraction: number) => calculateTakeHome({ fteSalary: m4Salary, fraction });
const partTimeM6 = calculateTakeHome({ fteSalary: mainRange.england[5], fraction: 0.6 });
const partTimeM4Rows = [1, 0.8, 0.6, 0.5, 0.4].map((fraction) => {
  const result = partTimeM4(fraction);
  return [fraction.toFixed(1), gbp(result.grossAnnual), gbp(result.netMonthly)];
});
const jobShareRows = ["Teacher A", "Teacher B"].map((label) => {
  const result = partTimeM4(0.5);
  return [label, "0.5", gbp(result.grossAnnual), `${(result.pensionRate * 100).toFixed(1)}%`, gbp(result.netMonthly)];
});
const m4LoanRows = ["none", "plan1", "plan2", "plan4", "plan5", "postgrad"].map((plan) => {
  const repayment = plan === "none" ? 0 : studentLoanFor(m4Salary, plan as StudentLoanPlan);
  const label = plan === "none" ? "No loan" : plan === "postgrad" ? "Postgraduate Loan (on top of any plan)" : studentLoanPlans[plan as Exclude<StudentLoanPlan, "none">].label;
  const netMonthly = plan === "postgrad" ? -repayment / 12 : calculateTakeHome({ fteSalary: m4Salary, studentLoan: plan as StudentLoanPlan }).netMonthly;
  return [label, plan === "none" ? "—" : gbp(studentLoanPlans[plan as Exclude<StudentLoanPlan, "none">].threshold), gbp(repayment), gbp(repayment / 12), plan === "postgrad" ? `−${gbp(repayment / 12)}` : gbp(netMonthly)];
});
const takeHomeByPointRows = [
  ...mainRange.england.map((salary, index) => [`M${index + 1}`, salary]),
  ...upperRange.england.map((salary, index) => [`U${index + 1}`, salary]),
].map(([point, salary]) => {
  const result = calculateTakeHome({ fteSalary: salary as number });
  return [point as string, gbp(salary as number), gbp(result.pensionContribution), gbp(result.incomeTax + result.nationalInsurance), gbp(result.netMonthly)];
});

const SOURCES = [
  teacherPaySources.stpcd,
  teacherPaySources.stpcdTlrPartTime2026,
  { label: "HMRC — Rates and thresholds for employers 2026 to 2027", url: "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027" },
  teacherPaySources.tpsMemberContributions2026,
  { label: "Student Loans Company — repayment thresholds", url: "https://www.gov.uk/repaying-your-student-loan/what-you-pay" },
];

export const calculatorPages: PageContent[] = [
  {
    slug: "teacher-pay-calculator",
    isPillar: true,
    hub: "calculator",
    title: "Teacher Pay Calculator 2026/27",
    metaTitle: "Teacher Pay Calculator UK 2026/27 — Take-Home Pay After Tax",
    metaDescription:
      "Free UK teacher pay calculator for 2026/27. Work out take-home pay from any STPCD pay point including pension, tax, NI, student loan, TLR and part-time hours.",
    primaryKeyword: "teacher pay calculator",
    secondaryKeywords: [
      "teachers pay calculator", "teacher salary calculator",
      "teacher take home pay calculator", "teachers take home pay calculator",
      "teacher salary calculator uk", "teacher wage calculator",
      "teacher pay take home calculator", "calculate teacher take home pay",
      "teacher tax calculator", "teacher pay after tax", "teacher pay scale calculator",
      "teacher pay calculator 2026", "teacher monthly take home pay calculator",
    ],
    calculator: "take-home",
    intro:
      "Pick your pay scale, region and hours to see exactly what lands in your bank account each month. This calculator uses the STPCD 2026/27 pay scales and 2026/27 tax rates, and shows every deduction line by line — pension, income tax, National Insurance and student loan.",
    keyTakeaways: [
      "A teacher on M1 outside London earns £34,069 in 2026/27 and takes home roughly £2,169 a month after pension, tax and National Insurance.",
      "Your Teachers' Pension contribution rate is set by annualised actual pensionable earnings for each eligible employment, not the full-time-equivalent pay point.",
      "Pension contributions reduce your income tax but not your National Insurance, because the TPS uses a net-pay arrangement rather than salary sacrifice.",
      "For England TLR1 and TLR2 from 1 September 2026, payment follows your share of the responsibility, not automatically your FTE; enter the actual award.",
      "Your employer pays 28.68% of your salary into the pension on top of what you contribute.",
    ],
    blocks: [
      { kind: "h2", text: "How to use the teacher pay calculator" },
      { kind: "p", text: "The calculator needs four things to give you an accurate figure: where you teach, which pay scale you are on, which point of that scale you have reached, and how many hours you work." },
      { kind: "ol", items: [
        "**Choose your region.** London weighting makes a substantial difference. Inner London M1 pays £41,729 against £34,069 in the rest of England — a gap of £7,660 before tax.",
        "**Choose your pay scale.** Most classroom teachers are on the Main Pay Range (M1–M6) or Upper Pay Range (U1–U3). Unqualified teachers, lead practitioners and the leadership group each have their own scale.",
        "**Choose your pay point.** This is printed on your payslip and in your pay statement each September.",
        "**Set your hours.** Full time is 100. If you teach three days a week that is usually 0.6 FTE, so enter 60.",
        "**Add allowances.** Enter your actual annual TLR award and SEN payment as pound amounts, not percentages.",
        "**Set your pension and student loan.** Nearly all teachers are in the Teachers' Pension Scheme unless they have actively opted out.",
      ]},
      { kind: "callout", tone: "tip", title: "Check against your payslip", text: "If the figure does not match your payslip, the usual causes are a non-standard tax code, salary sacrifice for childcare or a cycle scheme, or a mid-year pay point change. The calculator assumes the standard 1257L code." },

      { kind: "h2", text: "What gets deducted from a teacher's salary" },
      { kind: "p", text: "Four things come out of a teacher's gross pay before it reaches your account. They are taken in a specific order, and that order matters because it changes how much tax you pay." },
      { kind: "h3", text: "1. Teachers' Pension contributions" },
      { kind: "p", text: "This is taken first and it is tiered. Teachers’ Pensions bases the tier on annualised actual pensionable earnings for each eligible employment, not the FTE pay point. A teacher on U3 working 0.5 FTE normally has annualised earnings of £26,418 and is in the 7.4% tier." },
      { kind: "table", caption: "Teachers' Pension Scheme contribution tiers 2026/27", head: ["Annual pensionable earnings", "Contribution rate"], rows: [
        ["Up to £36,198.99", "7.4%"],
        ["£36,199 to £48,727.99", "8.9%"],
        ["£48,728 to £57,776.99", "9.9%"],
        ["£57,777 to £76,572.99", "10.5%"],
        ["£76,573 to £104,413.99", "11.6%"],
        ["£104,414 and above", "12%"],
      ]},
      { kind: "h3", text: "2. Income tax" },
      { kind: "p", text: "Income tax is charged on your pay after the pension contribution has been taken off. That is what makes the pension so efficient — you never pay tax on the money that goes into it. In England, Wales and Northern Ireland the first £12,570 is tax free, the next £37,700 is taxed at 20%, and anything above £50,270 is taxed at 40%." },
      { kind: "p", text: "Scotland has its own bands with six rates rather than three, starting at 19% and reaching 48%. If you teach in Scotland the calculator applies Scottish rates automatically." },
      { kind: "h3", text: "3. National Insurance" },
      { kind: "p", text: "National Insurance is calculated on your **gross** pay, before the pension is deducted. This is the single most common mistake in DIY salary spreadsheets. The Teachers' Pension Scheme is a net-pay arrangement, not salary sacrifice, so it saves you income tax but never saves you National Insurance." },
      { kind: "p", text: "You pay 8% on everything between £12,570 and £50,270, then 2% on anything above that. The full tier table and why the pension never saves National Insurance are covered in the [pension contributions guide](/teacher-pension-contributions/)." },
      { kind: "h3", text: "4. Student loan" },
      { kind: "p", text: "If you have a student loan, repayments are 9% of everything you earn above your plan's threshold — or 6% for a Postgraduate Loan. Most teachers who trained recently are on Plan 2 or Plan 5. PAYE rounds each monthly deduction down to the nearest pound." },
      { kind: "table", caption: "Student loan repayment thresholds 2026/27", head: ["Plan", "Annual threshold", "Rate"], rows: [
        ...loanThresholdRows,
      ]},

      { kind: "h2", text: "A worked example: M1 teacher outside London" },
      { kind: "p", text: "Here is the full calculation for a newly qualified teacher starting on M1 in the rest of England in 2026/27, in the Teachers' Pension Scheme with no student loan." },
      { kind: "table", caption: "M1, rest of England, full time, 2026/27", head: ["Line", "Working", "Annual"], rows: [
        ["Gross salary", "STPCD M1", gbp(m1Salary, 2)],
        ["Pension", `${gbp(m1Salary)} × 7.4%`, `−${gbp(m1TakeHome.pensionContribution, 2)}`],
        ["Taxable pay", `${gbp(m1Salary)} − ${gbp(m1TakeHome.pensionContribution, 2)} − ${gbp(m1TakeHome.personalAllowance)} allowance`, gbp(m1TakeHome.taxableIncome, 2)],
        ["Income tax", `${gbp(m1TakeHome.taxableIncome, 2)} × 20%`, `−${gbp(m1TakeHome.incomeTax, 2)}`],
        ["National Insurance", `(${gbp(m1Salary)} − ${gbp(12570)}) × 8%`, `−${gbp(m1TakeHome.nationalInsurance, 2)}`],
        ["Take-home pay", "", gbp(m1TakeHome.netAnnual, 2)],
      ]},
      { kind: "p", text: `That is **${gbp(m1TakeHome.netMonthly, 2)} a month**. Notice that National Insurance is charged on the full ${gbp(m1Salary)}, not on the ${gbp(m1Salary - m1TakeHome.pensionContribution)} left after the pension came out. Every pay point from M1 to U3 is tabulated on the dedicated [teacher take-home pay](/teacher-take-home-pay/) page.` },

      { kind: "h2", text: "Part-time and pro rata teacher pay" },
      { kind: "p", text: "Part-time teacher pay is worked out as a straight fraction of the full-time figure for your pay point. A 0.6 contract on M4 in the rest of England pays 60% of £40,941, which is £24,564." },
      { kind: "p", text: "Two things trip people up. First, the pension tier uses your annualised actual pensionable earnings for that employment, so part-time work can place you in a lower percentage tier. Second, directed time and non-contact time should be pro-rated too — a 0.6 teacher should not be doing five days of meetings. See the [part-time teacher pay calculator](/part-time-teacher-pay-calculator/) for the full breakdown." },
      { kind: "table", caption: "Common part-time fractions on M4 (rest of England, £40,941)", head: ["Fraction", "Typical days", "Gross salary"], rows: [
        ["1.0", "5 days", "£40,941"],
        ["0.8", "4 days", "£32,752"],
        ["0.6", "3 days", "£24,564"],
        ["0.5", "2.5 days", "£20,470"],
        ["0.4", "2 days", "£16,376"],
      ]},

      { kind: "h2", text: "TLR and SEN allowances" },
      { kind: "p", text: "Teaching and Learning Responsibility payments and SEN allowances sit on top of your pay point. They are paid as annual pound amounts and they are pensionable, so they increase both your take-home pay and the pension you build up." },
      { kind: "p", text: "For England schools covered by the STPCD, from 1 September 2026 TLR1 and TLR2 are based on the share of the responsibility you undertake, not automatically on your FTE. Enter the annual award your school has agreed. TLR3 is also not reduced for part-time hours; SEN and other allowances remain subject to ordinary pro-rata treatment." },
      { kind: "table", caption: "STPCD allowance ranges 2026/27", head: ["Allowance", "Minimum", "Maximum"], rows: [
        ["TLR 1", "£10,531", "£17,819"],
        ["TLR 2", "£3,651", "£8,913"],
        ["TLR 3 (fixed term)", "£727", "£3,600"],
        ["SEN allowance", "£2,885", "£5,690"],
      ]},
      { kind: "callout", tone: "warn", title: "TLR 3 is temporary", text: "TLR 3 payments are fixed-term and time-limited. They count for pension while you receive them but stop when the project ends, so do not build long-term plans around one." },

      { kind: "h2", text: "Teacher salary calculator: four scenarios worth checking" },
      { kind: "p", text: "A headline salary rarely answers the practical question. Before a September pay change, reduced timetable, responsibility post or loan repayment starts, run the two situations side by side. The difference in take-home pay is not simply the difference in gross salary because the pension tier, income-tax bands, National Insurance and loan thresholds can all move." },
      { kind: "table", caption: "How to model the common teacher salary decisions", head: ["If you are deciding…", "Set in the calculator", "Check in the result"], rows: [
        ["Whether to go part time", "Keep the same region, scale and point; change employment to 80, 60 or 50 FTE", "Gross annual pay, the TPS tier based on actual earnings, and the monthly figure you need to replace"],
        ["Whether a TLR is worth it", "Add the annual TLR amount while keeping your normal FTE", "The net monthly gain, not just the headline TLR; it also changes pensionable earnings"],
        ["How a new loan plan affects a promotion", "Keep the proposed salary and select your Student Loan and Postgraduate Loan where relevant", "Repayments triggered above the plan threshold, alongside the higher-rate tax position"],
        ["What a September pay-point move changes", "Compare the current point with the next point on the same scale", "Annual and monthly take-home difference, then budget for it only from the pay date your school confirms"],
      ]},
      { kind: "p", text: "For a clean comparison, change one assumption at a time and save the annual as well as monthly result. The calculator estimates a steady full-year position. A real mid-year change can produce a different first payslip because PAYE, arrears and payroll timing are cumulative." },

      { kind: "h2", text: "Common mistakes when working out teacher take-home pay" },
      { kind: "ul", items: [
        "**Using the wrong pension tier.** The tier follows annualised actual pensionable earnings for each eligible employment.",
        "**Deducting pension before National Insurance.** The TPS is not salary sacrifice. NI is charged on gross pay.",
        "**Forgetting London weighting bands.** There are four separate bands in England: rest of England, fringe, outer London and inner London.",
        "**Assuming September pay rises apply from April.** Teacher pay awards run with the school year from 1 September, unlike most public sector awards.",
        "**Entering TLR as a percentage.** It is an annual pound amount.",
        "**Ignoring the personal allowance taper.** Above £100,000 you lose £1 of allowance for every £2 earned, creating an effective 60% marginal rate.",
      ]},

      { kind: "h2", text: "How your pay increases over time" },
      { kind: "p", text: "There are three ways a teacher's pay goes up: moving up the pay scale, crossing to the Upper Pay Range, and the annual pay award." },
      { kind: "p", text: "Progression up the Main Pay Range is normally annual subject to satisfactory performance. Moving from M6 to U1 requires a successful threshold application and is not automatic. On top of that, the annual STPCD award — 3.5% for 2026/27 — lifts every point on every scale. Read more in the [teacher pay rise guide](/teacher-pay-rise/)." },
    ],
    faq: [
      { question: "How much does a teacher take home a month in 2026/27?", answer: "A teacher on M1 outside London (£34,069) takes home about £2,169 a month after pension, tax and National Insurance. On M6 (£46,940) it is roughly £2,809 a month, and on U3 (£52,835) about £3,138 a month. Inner London figures are higher because of London weighting." },
      { question: "Is the Teachers' Pension taken before or after tax?", answer: "Before tax. Your pension contribution is deducted from gross pay and income tax is charged on what is left, so you get full tax relief at your marginal rate. National Insurance, however, is still charged on the full gross figure because the scheme is a net-pay arrangement rather than salary sacrifice." },
      { question: "Why is my pension contribution higher than I expected?", answer: "The contribution tier uses annualised actual pensionable earnings for each eligible employment. A part-time teacher’s rate can therefore be lower than a full-time colleague’s on the same FTE point." },
      { question: "Does this calculator work for Scotland, Wales and Northern Ireland?", answer: "Yes. Wales uses its own 2026/27 advisory scale, which the calculator applies. Scotland uses the separate SNCT pay scale and Scottish income tax rates, while Northern Ireland has its own pay scale and uses rUK tax rates." },
      { question: "How do I work out 0.6 part-time teacher pay?", answer: "Multiply the full-time figure for your pay point by 0.6. On M4 in the rest of England that is £40,941 × 0.6 = £24,564 gross. Set the FTE field to 60 in the calculator to see the take-home figure with all deductions applied." },
      { question: "Are TLR payments pensionable?", answer: "Yes. TLR 1, TLR 2 and SEN allowances all count as pensionable pay, so they increase the pension you build up as well as your salary. TLR 3 is pensionable while you receive it but is fixed-term by design." },
      { question: "What tax code do most teachers have?", answer: "1257L is the standard code, giving the full £12,570 personal allowance. If you have a different code — because of a company benefit, underpaid tax from a previous year, or a second job — your take-home pay will differ from this estimate." },
      { question: "When do teacher pay rises take effect?", answer: "Teacher pay awards normally run from 1 September, in line with the school year. For England, the Government accepted a 3.5% 2026/27 award from 1 September 2026; the published points remain advisory until the relevant Pay Order is in force." },
      { question: "How do I compare a TLR, promotion or part-time change?", answer: "Run the current position first, then change only one input: FTE, pay point, TLR, SEN payment or loan. Compare the annual and monthly take-home figures, not gross salary alone. A real first payslip after a mid-year change can differ because PAYE and arrears are cumulative." }
    ],
    sources: SOURCES,
    updated: "2026-12-08",
  },

  {
    slug: "part-time-teacher-pay-calculator",
    hub: "calculator",
    title: "Part-Time Teacher Pay Calculator",
    metaTitle: "Part-Time Teacher Pay Calculator UK 2026/27 — Pro Rata",
    metaDescription:
      "Work out pro rata pay for part-time teachers. Enter your FTE fraction — 0.4, 0.5, 0.6, 0.8 — to see gross and take-home pay with the correct pension tier applied.",
    primaryKeyword: "part time teacher salary calculator",
    secondaryKeywords: [
      "part time teacher pay calculator", "teacher part time pay calculator",
      "part time teacher salary", "0.6 part time teacher salary calculator",
      "0.8 teacher salary calculator",
      "pro rata teacher salary calculator",
      "pro rata school salary calculator", "teachers part time pay calculator",
      "part time teacher salary uk", "part time teacher take home pay",
    ],
    calculator: "part-time",
    calculatorPreset: { fraction: 0.6 },
    intro:
      "Part-time teacher pay is a straight fraction of the full-time rate — but the pension tier is not. This calculator applies the correct pro rata salary and the right contribution tier, so the figure you see matches your payslip.",
    keyTakeaways: [
      "Part-time pay is the full-time figure for your pay point multiplied by your FTE fraction.",
      "Your pension contribution tier uses annualised actual pensionable earnings for the eligible employment.",
      `A 0.6 contract on M4 outside London pays ${gbp(partTimeM4(0.6).grossAnnual)} gross, roughly ${gbp(partTimeM4(0.6).netMonthly)} a month after deductions (no student loan).`,
      "For England TLR1 and TLR2 from 1 September 2026, payment follows the responsibility share rather than automatically your FTE; SEN remains pro-rated.",
      "Directed time, meetings and non-contact time should all be pro-rated too, not just your teaching timetable.",
    ],
    blocks: [
      { kind: "h2", text: "How part-time teacher pay is calculated" },
      { kind: "p", text: "Every part-time teaching contract is expressed as a fraction of full time, written as an FTE (full-time equivalent) figure. Your gross salary is simply the full-time rate for your pay point multiplied by that fraction, taken straight from the [main pay range](/main-pay-range/) for your region." },
      { kind: "p", text: "The STPCD requires the fraction to be based on the proportion of a full-timer's **directed time** you are contracted to work — not just the lessons you teach. A full-time teacher works 1,265 hours of directed time a year, so a 0.6 teacher should be directed for 759 hours." },
      { kind: "table", caption: "Standard part-time fractions", head: ["FTE", "Days per week", "Percentage", "Directed hours"], rows: [
        ["1.0", "5", "100%", "1,265"],
        ["0.8", "4", "80%", "1,012"],
        ["0.6", "3", "60%", "759"],
        ["0.5", "2.5", "50%", "633"],
        ["0.4", "2", "40%", "506"],
        ["0.2", "1", "20%", "253"],
      ]},

      { kind: "h2", text: "Part-time pay on every main scale point" },
      { kind: "p", text: "These are gross figures for the rest of England in 2026/27. Multiply by the London weighting uplift if you teach in the capital — see the [teacher pay scale tables](/teacher-pay-scale/)." },
      { kind: "table", caption: "Pro rata gross salary by pay point and fraction (rest of England, 2026/27)", head: ["Point", "Full time", "0.8", "0.6", "0.5", "0.4"], rows: [
        ["M1", "£34,069", "£27,254", "£20,441", "£17,034", "£13,627"],
        ["M2", "£36,042", "£28,834", "£21,625", "£18,021", "£14,417"],
        ["M3", "£38,400", "£30,720", "£23,040", "£19,200", "£15,360"],
        ["M4", "£40,941", "£32,752", "£24,564", "£20,470", "£16,376"],
        ["M5", "£43,529", "£34,823", "£26,117", "£21,765", "£17,412"],
        ["M6", "£46,940", "£37,551", "£28,163", "£23,470", "£18,776"],
        ["U1", "£49,134", "£39,307", "£29,480", "£24,567", "£19,654"],
        ["U2", "£50,956", "£40,764", "£30,573", "£25,478", "£20,382"],
        ["U3", "£52,835", "£42,268", "£31,701", "£26,418", "£21,134"],
      ]},

      { kind: "h2", text: "Part-time take-home pay at common fractions" },
      { kind: "p", text: "Gross is only half the answer — most people want the monthly net figure. The table below shows both for an M4 teacher in the rest of England, calculated through the standard deduction order: pension tier set from annualised actual pensionable earnings, income tax on gross minus pension minus the personal allowance, and National Insurance on the full gross." },
      { kind: "table", caption: "M4 (£40,941 FTE) part-time pay, rest of England 2026/27 (calculated)", head: ["FTE", "Gross annual", "Monthly take-home"], rows: partTimeM4Rows },
      { kind: "p", text: `Dropping from full time to 0.8 cuts gross by about ${gbp(partTimeM4(1).grossAnnual - partTimeM4(0.8).grossAnnual)} but cuts take-home by about ${gbp(partTimeM4(1).netAnnual - partTimeM4(0.8).netAnnual)} a year in this example. The personal allowance and National Insurance thresholds do not shrink with your hours.` },

      { kind: "h2", text: "The pension tier trap for part-time teachers" },
      { kind: "p", text: "This is a common source of confusion on part-time payslips. Your Teachers' Pension contribution rate is determined by your **annualised actual pensionable earnings for that eligible employment**, not the full-time-equivalent pay point." },
      { kind: "p", text: "Take a teacher on U3 in the rest of England working 0.5 FTE. Their actual salary is £26,418. Annualising those actual pensionable earnings puts them in the 7.4% band." },
      { kind: "table", caption: "Why FTE pay is not the TPS tier basis", head: ["Basis", "Salary used", "Tier", "Annual contribution"], rows: [
        ["Correct annualised actual-pay basis", "£26,418", "7.4%", "£1,955"],
        ["Full-time-equivalent U3 (not the tier basis)", "£52,835", "9.9%", "Not applicable"],
        ["If 9.9% were incorrectly applied to actual pay", "£26,418", "9.9%", "£2,615"],
      ]},
      { kind: "callout", tone: "info", title: "Why it works this way", text: "Teachers’ Pensions annualises actual pensionable earnings in the pay period for each eligible employment. The result determines the tier, so reduced hours can put a part-time teacher in a lower tier." },

      { kind: "h2", text: "What you actually build up in pension" },
      { kind: "p", text: "Part-time service still counts fully towards your pension — it is just scaled. Each year you build 1/57th of your actual pensionable pay, so a 0.6 teacher builds 60% of what a full-timer on the same point builds." },
      { kind: "p", text: "Critically, part-time service does not reduce your years of membership for qualifying purposes. Ten years at 0.5 FTE is still ten years of membership, it simply produces a smaller pension. Model it with the [teachers' pension calculator](/teacher-pension-calculator/)." },

      { kind: "h2", text: "Allowances and part-time work" },
      { kind: "p", text: "For England schools covered by the STPCD, TLR1 and TLR2 are now based on the share of the responsibility you undertake, not automatically on your teaching FTE. A 0.6 teacher awarded the full £5,000 TLR2 for their responsibility receives £5,000, while a teacher who undertakes 60% of that responsibility may receive £3,000." },
      { kind: "p", text: "The responsibilities and payment should be agreed in writing with the employer and be capable of being undertaken within the teacher's normal part-time hours. TLR3 is also not reduced for part-time hours. SEN and other allowances continue to use the ordinary pro-rata principle." },

      { kind: "h2", text: "Part-time pay and job sharing" },
    { kind: "p", text: "Job shares are the most common way schools offer fractions below 0.8. Two teachers share one full-time post, typically at 0.5 each, and each is paid strictly on their own fraction of the pay point attached to the post. The post has one pay point — say M4 — and each sharer earns half of it. There is no bonus or penalty for sharing: the STPCD treats a job share as a part-time post for each holder." },
    { kind: "p", text: "The important point for job-sharers is that Teachers’ Pensions assesses each eligible employment using annualised actual pensionable earnings. Two 0.5 sharers on an M4 post earning around £20,471 are each normally in the 7.4% tier, subject to pensionable allowances." },
    { kind: "table", caption: "Job share example: M4 post (£40,941), rest of England 2026/27", head: ["Sharer", "Fraction", "Actual salary", "Pension tier", "Monthly take-home"], rows: jobShareRows },

    { kind: "h2", text: "How the September pay award works for part-time staff" },
    { kind: "p", text: "Part-time teachers receive the annual pay award in exactly the same way as full-time colleagues: the award lifts every point on every scale from 1 September, and your fraction is then applied to the new figure. A 0.6 teacher on M4 received the full 3.5% uplift on the full-time rate before pro-rating, so there is no second-class treatment in percentage terms. The net effect of that award at each pay point is tabulated in the [pay rise guide](/teacher-pay-rise/)." },
    { kind: "p", text: "Where part-time staff sometimes lose out is progression rather than the award. Pay point progression is decided on performance evidence, and part-time teachers are occasionally overlooked because they are less visible around school. Your appraisal should be conducted against the same standards as a full-timer, proportionate to your contracted duties — if you have been on the same point for more than a year without an application outcome, raise it formally." },
    { kind: "callout", tone: "tip", title: "Check your September payslip twice", text: "Part-time payslips contain two moving parts in autumn: the new award and the annualised actual-earnings pension tier assessment. If either is wrong the error compounds every month, so compare September's gross against the published scale times your fraction." },

    { kind: "h2", text: "Checking a part-time offer before you accept it" },
    { kind: "p", text: `Before signing, convert the advertised fraction into two numbers: gross annual pay and expected monthly take-home. A 0.6 FTE role on M6 outside London means about ${gbp(partTimeM6.grossAnnual)} gross and ${gbp(partTimeM6.netMonthly)} net a month with no student loan. Run the fraction through the calculator above, then confirm the directed time budget attached to the post covers your actual duties — the most common complaint among part-time teachers is being paid for four days while carrying five days of responsibility.` },

    { kind: "h2", text: "Common part-time pay mistakes" },
      { kind: "ul", items: [
        "**Being timetabled for more than your fraction.** A 0.6 teacher directed for four days is working 0.8 for 0.6 pay.",
        "**Attending all meetings and INSET regardless of fraction.** Directed time includes meetings, parents' evenings and INSET, and should be pro-rated.",
        "**Assuming pension is cheaper.** The tier follows annualised actual pensionable earnings, so reduced hours can lower the percentage.",
        "**Forgetting PPA time is pro-rated too.** You are entitled to 10% of your timetabled teaching time as PPA, calculated on your actual timetable.",
        "**Assuming TLR follows teaching FTE.** In England, TLR1/2 follows the responsibility share agreed with your employer; SEN remains pro-rated.",
      ]},
    ],
    faq: [
      { question: "How do I calculate 0.6 part-time teacher salary?", answer: `Multiply the full-time salary for your pay point by 0.6. On M4 in the rest of England that is ${gbp(partTimeM4(0.6).grossAnnual)} gross. After pension, tax and National Insurance, that is about ${gbp(partTimeM4(0.6).netMonthly)} a month if there is no student loan.` },
      { question: "Do part-time teachers pay a lower pension rate?", answer: "Sometimes. The contribution tier uses annualised actual pensionable earnings for each employment. A part-time teacher may therefore pay a lower percentage as well as a lower cash amount." },
      { question: "Is part-time teacher pay pro rata exactly?", answer: "Yes, gross salary is an exact fraction of the full-time rate. Take-home pay is not exactly proportional though, because the personal allowance and National Insurance thresholds are fixed amounts, so part-time teachers keep a slightly higher percentage of their gross pay." },
      { question: "Are TLR payments pro-rated for part-time teachers?", answer: "For England schools covered by the STPCD, not automatically. From 1 September 2026, a TLR1 or TLR2 payment is based on the proportion of the responsibility undertaken. A 0.6 teacher awarded the full responsibility can receive the full £5,000; a teacher doing 60% of it may receive £3,000. The agreement should be in writing. TLR3 is also not reduced for part-time hours; SEN remains pro-rated." },
      { question: "Does part-time work reduce my years of pension membership?", answer: "No. Ten years at 0.5 FTE still counts as ten years of scheme membership for qualifying purposes. It produces a smaller pension because you build 1/57th of your actual pay each year, but your membership length is unaffected." },
      { question: "Is it worth going part-time as a teacher financially?", answer: `In the M4 example above, moving to 0.6 FTE cuts gross pay by about ${gbp(partTimeM4(1).grossAnnual - partTimeM4(0.6).grossAnnual)} and take-home by about ${gbp(partTimeM4(1).netAnnual - partTimeM4(0.6).netAnnual)} per year. Pension accrual is based on actual pensionable pay.` },
    { question: "Do part-time teachers get PPA time?", answer: "Yes. The guaranteed 10% PPA entitlement is calculated on your own timetabled teaching time, so a 0.6 teacher receives 10% of their actual timetable, not 10% of a full-timer's. It should be timetabled, not added to your directed hours." },
    { question: "How many directed hours should a 0.6 teacher work?", answer: "A full-time teacher works 1,265 directed hours a year, so 0.6 FTE is 759 hours. That includes teaching, meetings, parents' evenings and INSET — not just your timetabled lessons." },
    ],
    sources: SOURCES,
    updated: "2026-12-08",
  },

  {
    slug: "teacher-take-home-pay",
    hub: "calculator",
    title: "Teacher Take-Home Pay After Tax",
    metaTitle: "Teacher Take-Home Pay 2026/27 — What Teachers Earn After Tax",
    metaDescription:
      "What UK teachers take home after pension, tax and National Insurance in 2026/27, shown for every pay point from M1 to U3, leadership posts and with student loans.",
    primaryKeyword: "teacher take home pay",
    secondaryKeywords: [
      "take home pay calculator teacher", "teachers take home pay",
      "take home pay teacher", "teacher pay after tax",
      "teacher salary after tax", "teacher net pay",
      "teacher net salary calculator", "teacher monthly take home pay",
      "how much do teachers take home a month", "teacher salary after tax uk",
    ],
    calculator: "take-home",
    intro:
      "Gross salary is not what you live on. This page shows the actual monthly take-home figure for every teacher pay point in 2026/27, with the full deduction breakdown behind each number.",
    keyTakeaways: [
      "An M1 teacher outside London takes home £2,169 a month; on U3 it is £3,138.",
      "Total deductions run at roughly 24% of gross on M1, rising to about 28% on U3.",
      "The pension is the largest single deduction for most teachers before they reach the higher-rate threshold.",
      "Inner London teachers take home more in cash but face the same percentage deduction structure.",
      "Crossing £50,270 pushes each extra pound into 40% tax plus 2% NI.",
    ],
    blocks: [
      { kind: "h2", text: "Teacher take-home pay by pay point" },
      { kind: "p", text: "These figures assume the standard 1257L tax code, membership of the Teachers' Pension Scheme, no student loan and no other taxable income. Change any of those in the calculator above." },
      { kind: "table", caption: "Monthly take-home pay, rest of England, 2026/27, full time, in pension", head: ["Point", "Gross salary", "Pension", "Tax + NI", "Monthly take-home"], rows: [
        ...takeHomeByPointRows,
      ]},
      { kind: "callout", tone: "info", title: "Why the jump between M5 and M6 looks odd", text: "M6 crosses into the 9.9% pension tier at £48,727.99, so the pension deduction rises faster than salary at that step. The same happens again at £57,776.99 for the next tier." },

      { kind: "h2", text: "Teacher take-home pay with a student loan" },
      { kind: "p", text: "Student loan repayments are calculated on gross pay and collected through PAYE, so they reduce your take-home pound for pound. The plan you are on matters more than most people realise: on the same M4 salary the difference between Plan 4 and Plan 5 is over £700 a year." },
      { kind: "table", caption: "Monthly take-home for an M4 teacher (£40,941) by student loan plan, 2026/27", head: ["Plan", "Threshold", "Annual repayment", "Monthly repayment", "Monthly take-home"], rows: [
        ...m4LoanRows,
      ]},
      { kind: "p", text: "The pattern surprises people: Plan 2 costs less than Plan 1 or Plan 5 at this salary because its threshold is the highest of the undergraduate plans. Repayment terms also differ by plan — check which plan you are actually on before assuming the standard advice holds, because the write-off periods are not the same. If you are unsure what you would repay at a different salary, the [teacher tax calculator](/teacher-tax-calculator/) shows how each deduction line moves with pay." },

      { kind: "h2", text: "Take-home pay on leadership salaries" },
      { kind: "p", text: "Leadership salaries change the picture in two ways: the pension contribution tier climbs steeply, and income starts crossing into the 40% band once taxable pay passes £37,700 above the allowance — roughly £56,000 of gross for a scheme member." },
      { kind: "table", caption: "Leadership take-home examples, rest of England, full time in pension, no student loan", head: ["Post (typical)", "Salary", "Pension", "Income tax", "NI", "Monthly take-home"], rows: [
        ["L1 (entry assistant head)", "£53,586", "£5,305", "£7,142", "£3,082", "£3,171"],
        ["L12 (secondary deputy)", "£70,275", "£7,379", "£12,590", "£3,416", "£3,907"],
        ["L15 (experienced deputy)", "£75,664", "£7,945", "£14,520", "£3,524", "£4,140"],
        ["L20 (large school head)", "£85,547", "£9,923", "£17,681", "£3,722", "£4,518"],
      ]},
      { kind: "p", text: "L15 remains in the 10.5% pension tier; the rate rises to 11.6% above £76,572.99. The full spine values and role mapping are in the [leadership pay scale guide](/leadership-pay-scale/)." },

      { kind: "h2", text: "Take-home pay across the regions" },
      { kind: "p", text: "The same pay point produces different net figures depending on where you teach, because the gross salary differs while the deduction structure stays similar. Scotland also applies its own income tax bands with a slightly lower higher-rate threshold." },
      { kind: "table", caption: "Monthly take-home at M4 by region, 2026/27, full time in pension (calculated)", head: ["Region", "Gross salary", "Monthly take-home"], rows: [
        ["Rest of England / Wales", "£40,941", "£2,515"],
        ["London Fringe", "£42,513", "£2,600"],
        ["Outer London", "£45,672", "£2,772"],
        ["Inner London", "£47,961", "£2,864"],
        ["Scotland (M4 on SNCT scale)", "£42,336", "£2,584"],
      ]},
      { kind: "p", text: "The inner London M4 premium is £7,021 of gross but about £349 of extra net each month — roughly 60% survives deductions, as with any taxed uplift. A Scottish teacher on the equivalent point keeps slightly more of their salary than the raw tax bands suggest because Scottish thresholds differ in both directions; the full Scottish picture is in the [Scottish guide](/teacher-pension-scotland/)." },

      { kind: "h2", text: "Reading these figures off an actual payslip" },
      { kind: "p", text: "Schools run payroll monthly but annual figures divide unevenly across the year, which is why some months look wrong. Pension contributions are assessed per pay period on that month's pensionable pay; tax accumulates cumulatively on most codes, so a September pay rise produces one odd payslip and then settles. If your school divides salary into twelve equal payments, the figures here should match every month apart from transition months around a pay award or pay point change." },
      { kind: "p", text: "Three lines on the payslip map directly onto this page: gross pay, the pension deduction shown as TP or TPS, and PAYE tax. National Insurance appears as an employee NI figure. Anything else — union subscriptions, cycle schemes, childcare salary sacrifice — sits outside the calculation used here and explains most discrepancies. Part-time teachers should pro-rate these figures using the [part-time pay calculator](/part-time-teacher-pay-calculator/), and the reasoning behind each deduction rate is documented in our [methodology](/methodology/)." },

      { kind: "h2", text: "Your effective hourly rate" },
      { kind: "p", text: "Dividing take-home by contracted hours gives a more honest comparison than gross salary, particularly against non-teaching jobs advertised as annual figures. Using the 1,265 directed hours a classroom teacher is contracted for:" },
      { kind: "table", caption: "Net hourly rate on contracted directed hours (rest of England, in pension, no loan)", head: ["Point", "Gross salary", "Annual take-home", "Net hourly rate"], rows: [
        ["M1", "£34,069", "£26,032", "£20.58"],
        ["M3", "£38,400", "£28,526", "£22.55"],
        ["M6", "£46,940", "£33,711", "£26.65"],
        ["U3", "£52,835", "£37,657", "£29.77"],
      ]},
      { kind: "callout", tone: "warn", title: "Directed hours understate real hours", text: "Many teachers work well beyond 1,265 hours, so the true net rate per hour worked is lower than these figures. That is an argument for protecting your directed time budget rather than ignoring the calculation — see how pro-rating works on the part-time pay guide if your fraction does not match your workload." },

      { kind: "h2", text: "Where the money actually goes" },
      { kind: "p", text: "For a teacher on M4 earning £40,941, the deductions break down like this." },
      { kind: "table", caption: "M4 deduction breakdown, rest of England 2026/27", head: ["Deduction", "Annual", "Monthly", "% of gross"], rows: [
        ["Teachers' Pension (8.9%)", "£3,521", "£293", "8.9%"],
        ["Income tax", "£4,970", "£414", "12.1%"],
        ["National Insurance", "£2,270", "£189", "5.5%"],
        ["Total deductions", "£10,760", "£897", "26.3%"],
        ["Take-home", "£30,180", "£2,515", "73.7%"],
      ]},

      { kind: "h2", text: "London weighting and take-home pay" },
      { kind: "p", text: "London weighting is paid as a higher pay scale rather than a separate allowance, so the whole salary shifts up. An inner London M1 teacher on £41,729 takes home about £2,558 a month against £2,169 outside London." },
      { kind: "p", text: "Because the extra pay is taxed, roughly three fifths of the inner London premium reaches your bank account. On M1, the £7,660 gross premium becomes about £4,661 of extra take-home a year." },

      { kind: "h2", text: "What raises and lowers your take-home pay" },
      { kind: "h3", text: "Things that reduce it" },
      { kind: "ul", items: [
        "**Student loan repayments** — 9% of everything over your threshold, or 6% for a Postgraduate Loan.",
        "**AVCs** — voluntary extra pension saving, which reduces take-home now in exchange for a bigger pot later.",
        "**A non-standard tax code** — often caused by underpaid tax from a previous year.",
        "**Union subscriptions and other payroll deductions** — usually taken after tax.",
      ]},
      { kind: "h3", text: "Things that increase it" },
      { kind: "ul", items: [
        "**TLR and SEN allowances** — pensionable and taxable, but a net gain.",
        "**Moving up the pay scale** in September.",
        "**The annual pay award** — 3.5% for 2026/27.",
        "**Opting out of the pension** — raises take-home now but costs far more in lost employer contributions and guaranteed pension.",
      ]},
      { kind: "callout", tone: "warn", title: "Think hard before opting out of the pension", text: "Leaving the Teachers' Pension Scheme gives up an employer contribution worth 28.68% of your salary. On M4 that is over £11,700 a year of value handed back. It is almost never the right call for a short-term cash-flow problem." },
    ],
    faq: [
      { question: "How much does take-home pay vary by region?", answer: "At M4, a rest-of-England or Wales teacher takes home about £2,515 a month, rising to £2,600 on the London fringe, £2,772 in outer London and £2,864 in inner London for 2026/27. The gross premium is always larger than the net gain because the uplift is taxed and attracts pension contributions like any other pay." },
    { question: "How much does a teacher take home after tax?", answer: "A teacher on M1 outside London takes home about £2,169 a month from a £34,069 salary. On M6 (£46,940) it is roughly £2,809, and on U3 (£52,835) about £3,138. Deductions run at 24% to 29% of gross depending on the pay point." },
      { question: "What percentage of a teacher's salary is deducted?", answer: "Between about 24% and 29% for most classroom teachers. On M1 it is roughly 24% (pension 7.4%, tax around 11%, NI around 5%). By U3 total deductions reach about 29% as more income falls into the higher pension tier and the tax bands." },
      { question: "Do teachers pay more National Insurance than other workers?", answer: "No. Teachers pay standard Class 1 employee National Insurance at 8% between £12,570 and £50,270 and 2% above. What differs is the pension, which is a higher contribution than most private-sector schemes but comes with a guaranteed inflation-linked benefit." },
      { question: "How much more do inner London teachers take home?", answer: "An inner London M1 teacher takes home roughly £2,558 a month against £2,169 outside London — about £389 more. The gross premium is £7,660 but pension, tax and National Insurance take roughly two fifths of it." },
      { question: "How much does a teacher take home a month with a student loan?", answer: "It depends on the plan. An M4 teacher on £40,941 takes home about £2,421 a month on Plan 2, £2,403 on Plan 1, £2,454 on Plan 4 or £2,395 on Plan 5, against £2,515 with no loan. A Postgraduate Loan deducts roughly another £100 a month on top of any undergraduate plan." },
      { question: "Why is my take-home pay different from these figures?", answer: "The usual causes are a non-standard tax code, a student loan this page's default excludes, salary sacrifice schemes such as childcare or a cycle to work, union subscriptions, or being mid-transition after a September pay rise. Check your payslip's gross pay first: if that differs, your pay point or region is entered differently." },
      { question: "What net hourly rate do teachers earn?", answer: "On contracted directed hours, an M1 teacher keeps about £20.58 per hour net, rising to £29.77 on U3 in the rest of England for 2026/27. Because many teachers work beyond their 1,265 contracted hours, the real rate per hour worked is usually lower." },
      { question: "Does opting out of the pension increase take-home pay?", answer: "Yes, immediately, but it is usually a poor trade. You give up an employer contribution of 28.68% of salary and a guaranteed inflation-linked pension. On M4 that employer contribution alone is worth over £11,700 a year." },
    ],
    sources: SOURCES,
    updated: UPDATED,
  },
];
