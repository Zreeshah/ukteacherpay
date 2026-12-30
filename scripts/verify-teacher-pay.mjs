import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Module = require("node:module");
const ts = require("typescript");
const root = path.resolve(import.meta.dirname, "..");

const originalResolve = Module._resolveFilename;
Module._resolveFilename = function resolveTeacherPayAlias(request, parent, isMain, options) {
  if (request.startsWith("@/")) {
    return originalResolve(path.join(root, request.slice(2)), parent, isMain, options);
  }
  return originalResolve(request, parent, isMain, options);
};

require.extensions[".ts"] = function compileTypeScript(module, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  module._compile(output.outputText, filename);
};

const { availableScales, leadershipSpine, pointsForScale, resolvePayPointId, resolvePayScaleId } = require(path.join(root, "data/teacher-pay-scales.ts"));
const { studentLoanPlans, tpsScheme } = require(path.join(root, "data/tax-rates.ts"));
const { calculateTakeHome, tpsRate } = require(path.join(root, "lib/payroll.ts"));
const { projectTakeHome } = require(path.join(root, "lib/take-home-scenarios.ts"));
const { calculateMaternityPay, SMP_STANDARD_WEEKLY_2026 } = require(path.join(root, "lib/maternity.ts"));
const { leadershipPages } = require(path.join(root, "content/pages/leadership.ts"));
const { policyPages } = require(path.join(root, "content/pages/policy.ts"));
const { planningPages } = require(path.join(root, "content/pages/planning.ts"));
const { pensionExtras2Pages } = require(path.join(root, "content/pages/pension-extras-2.ts"));
const { payScalePages } = require(path.join(root, "content/pages/pay-scales.ts"));
const { calculatorPages } = require(path.join(root, "content/pages/calculators.ts"));

const { calculatePensionCommutation, projectCarePension, statutoryRedundancy } = require(path.join(root, "lib/pension.ts"));

const approx = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 0.005, message);
const careProjection = projectCarePension({ currentSalary: 50000, fraction: 0.6, yearsToRetirement: 1 });
approx(careProjection.totalContributions, 2220, "CARE member tier uses actual part-time earnings");
const cash = calculatePensionCommutation({ annualPension: 20000 });
approx(cash.taxFreeCash, 85714.285714, "maximum CARE lump sum");
approx(cash.residualPension, 12857.142857, "pension remaining after max lump sum");
approx(calculatePensionCommutation({ annualPension: 10000, automaticLumpSum: 30000 }).taxFreeCash, 53571.428571, "legacy automatic cash counts toward the maximum");
approx(calculatePensionCommutation({ annualPension: 20000, availableLumpSumAllowance: 12000 }).taxFreeCash, 12000, "available allowance caps tax-free cash");
for (const [jurisdiction, total] of [["great-britain", 22530], ["northern-ireland", 23490]]) {
  assert.equal(statutoryRedundancy({ age: 65, yearsService: 20, weeklyPay: 1000, jurisdiction }).total, total, "2026 redundancy cap for " + jurisdiction);
}
const maternityEligibility = { annualSalary: 8000, burgundyBookApplies: false, hasOneYearTeachingService: false, has26WeeksCurrentEmployment: true };
assert.equal(calculateMaternityPay({ ...maternityEligibility, averageWeeklyEarnings: 128.99 }).route, "ma-only");
const maternityAtThreshold = calculateMaternityPay({ ...maternityEligibility, averageWeeklyEarnings: 129 });
assert.equal(maternityAtThreshold.route, "smp-only");
assert.equal(maternityAtThreshold.periods[0].weeklyAmount, 116.10);
assert.equal(calculateMaternityPay({ ...maternityEligibility, burgundyBookApplies: true, hasOneYearTeachingService: true, averageWeeklyEarnings: 128.99 }).route, "burgundy-with-ma");

const rateCases = [
  [36198.99, 0.074], [36199, 0.089], [48727.99, 0.089], [48728, 0.099],
  [57776.99, 0.099], [57777, 0.105], [76572.99, 0.105], [76573, 0.116],
  [104413.99, 0.116], [104414, 0.12],
];
for (const [salary, expected] of rateCases) {
  assert.equal(tpsRate(salary), expected, `TPS tier at £${salary}`);
}

// Compare against published 2026/27 tax and pension cases, not the constants
// under test. Tax is isolated by turning pensions off for these cases.
for (const [fteSalary, expectedTax] of [[120000, 39432], [125140, 42516], [125141, 42516.45]]) {
  const result = calculateTakeHome({ fteSalary, inPension: false });
  assert.ok(Math.abs(result.incomeTax - expectedTax) < 0.005, `England income tax on £${fteSalary}`);
}
const scottishTax = calculateTakeHome({ fteSalary: 70000, regime: "scotland", inPension: false });
assert.ok(Math.abs(scottishTax.incomeTax - 17382.05) < 0.005, "2026/27 Scottish lower bands");
const scottishTop = calculateTakeHome({ fteSalary: 125140, regime: "scotland", inPension: false });
assert.ok(!scottishTop.taxBands.some((band) => band.rate === 0.48), "Scottish top rate must not start early");
const scottishPension = calculateTakeHome({ fteSalary: 70000, regime: "ruk", pensionRegion: "scotland" });
assert.ok(Math.abs(scottishPension.pensionContribution - 8211) < 0.005);
assert.equal(scottishPension.employerPension, 18200);
assert.ok(scottishPension.taxBands.some((band) => band.rate === 0.4), "pension jurisdiction must not imply tax residence");
assert.equal(tpsRate(67975.99, "scotland"), 0.1061);
assert.equal(tpsRate(67976, "scotland"), 0.1173);
const niPension = calculateTakeHome({ fteSalary: 70000, pensionRegion: "northern-ireland" });
assert.ok(Math.abs(niPension.pensionContribution - 7364) < 0.005);
assert.ok(Math.abs(niPension.employerPension - 20370) < 0.005);

const partTime = calculateTakeHome({ fteSalary: 53586, fraction: 0.6 });
assert.equal(partTime.grossAnnual, 32151.6, "part-time gross pay");
assert.equal(partTime.pensionRate, 0.074, "part-time L1 must use actual pensionable earnings");
assert.ok(
  Math.abs(partTime.pensionContribution - 2379.2184) < 0.000001,
  "part-time TPS contribution",
);
assert.ok(
  Math.abs(partTime.employerPension - (partTime.pensionableEarnings * tpsScheme.employerContribution)) < 0.000001,
  "employer contribution must use the published TPS rate",
);

const partTimeWithSen = calculateTakeHome({ fteSalary: 40000, allowances: 4000, fraction: 0.6 });
assert.equal(partTimeWithSen.grossAnnual, 26400, "part-time SEN allowance must be pro-rated with salary");
assert.equal(partTimeWithSen.pensionableEarnings, 26400, "pensionable SEN allowance must be included in TPS earnings");
assert.equal(partTimeWithSen.pensionRate, 0.074, "SEN allowance scenario TPS tier");
assert.equal(partTimeWithSen.pensionContribution, 1953.6, "pension contribution must include the pro-rated SEN allowance");

const partTimeWithFullTlr = calculateTakeHome({ fteSalary: 40000, tlr: 5000, fraction: 0.6 });
assert.equal(partTimeWithFullTlr.grossAnnual, 29000, "a £5,000 TLR award must not be automatically reduced to £3,000 at 0.6 FTE");
assert.equal(partTimeWithFullTlr.pensionableEarnings, 29000, "the actual TLR award must be included in TPS earnings");

const projection = projectTakeHome({ fteSalary: 34069, fraction: 1, studentLoan: "plan2" }, 0.035);
assert.equal(projection.length, 3, "three-year scenario length");
assert.ok(projection[0].fteSalary > 34069, "scenario applies a user-supplied base-pay assumption");
assert.ok(
  Math.abs(projection[0].result.studentLoanRepayment - 528.87735) < 0.000001,
  "scenario keeps the shared current-year loan rules",
);

assert.deepEqual(
  Object.fromEntries(Object.entries(studentLoanPlans).map(([plan, config]) => [plan, config.threshold])),
  { plan1: 26900, plan2: 29385, plan4: 33795, plan5: 25000, postgrad: 21000 },
  "2026/27 student-loan thresholds",
);
const m1Plan2 = calculateTakeHome({ fteSalary: 34069, studentLoan: "plan2" });
assert.equal(m1Plan2.studentLoanRepayment, 421.56, "M1 Plan 2 annual repayment");
assert.ok(
  Math.abs(m1Plan2.netAnnual - 25610.8352) < 0.000001,
  "M1 Plan 2 take-home must include the current repayment threshold",
);

const { monthlyLoanDeduction, estimateMonthlyStudentLoans } = require(path.join(root, "lib/student-loan.ts"));
assert.deepEqual(estimateMonthlyStudentLoans(40941, "postgrad", true),
  { primaryMonthly: 99, pgMonthly: 0, includesAdditionalPg: false, total: 99 }, "PGL cannot be deducted twice");
assert.deepEqual(estimateMonthlyStudentLoans(40941, "plan2", true),
  { primaryMonthly: 86, pgMonthly: 99, includesAdditionalPg: true, total: 185 }, "100% M4 Plan 2 and PGL");
assert.equal(estimateMonthlyStudentLoans(20470.50, "plan2", true).total, 0, "50% M4 below both thresholds");
assert.equal(estimateMonthlyStudentLoans(20470.50, "postgrad", true).total, 0);
assert.equal(estimateMonthlyStudentLoans(40941, "plan2", false).total, 86);
for (const [plan, threshold, positivePay, positiveDeduction] of [
  ["plan1", 2241.66, 2286.11, 4],
  ["plan2", 2448.75, 2459.87, 1],
  ["plan4", 2816.25, 2827.37, 1],
  ["plan5", 2083.33, 2183.33, 9],
  ["postgrad", 1750, 1766.67, 1],
]) {
  assert.equal(monthlyLoanDeduction(threshold, plan), 0, plan + " exact threshold");
  assert.equal(monthlyLoanDeduction(positivePay - 0.01, plan), positiveDeduction - 1, plan + " penny below deduction boundary");
  assert.equal(monthlyLoanDeduction(positivePay, plan), positiveDeduction, plan + " exact deduction boundary");
}
assert.equal(estimateMonthlyStudentLoans(27433.32, "plan1", false).total, 4);
assert.equal(estimateMonthlyStudentLoans(26199.96, "plan5", false).total, 9);
assert.equal(estimateMonthlyStudentLoans(38400, "plan2", false).total * 12, 804);

const studentLoanPage = planningPages.find((page) => page.slug === "student-loan-repayment-calculator");
const studentLoanThresholdTable = studentLoanPage?.blocks.find(
  (block) => block.kind === "table" && block.caption === "Repayment thresholds and rates, 2026/27 tax year",
);
assert.deepEqual(studentLoanThresholdTable?.rows, [
  ["Plan 1", "£26,900", "9%"],
  ["Plan 2", "£29,385", "9%"],
  ["Plan 4 (Scotland)", "£33,795", "9%"],
  ["Plan 5", "£25,000", "9%"],
  ["Postgraduate Loan (PGL)", "£21,000", "6%"],
], "student-loan guide thresholds must match the calculator data");
const studentLoanWorkedTable = studentLoanPage?.blocks.find(
  (block) => block.kind === "table" && block.caption.startsWith("12 equal monthly PAYE deductions"),
);
assert.deepEqual(studentLoanWorkedTable?.rows, [34069, 40941, 52835].map((salary, index) => [
  ["M1 £34,069", "M4 £40,941", "U3 £52,835"][index],
  ...["plan2", "plan5", "postgrad"].map(plan => "£" + (estimateMonthlyStudentLoans(salary, plan, false).total * 12).toLocaleString("en-GB")),
]), "guide table must match equal monthly PAYE deductions");
const studentLoanFaq = studentLoanPage?.faq.find((item) => item.question === "Does my pension contribution reduce my student loan repayment?");
assert.match(studentLoanFaq?.answer ?? "", /^No for ordinary Teachers’ Pensions net-pay contributions/, "student-loan guide must not treat net-pay pension contributions as reducing repayment");

const consultationPage = pensionExtras2Pages.find((page) => page.slug === "teachers-pension-contribution-changes-2027");
const proposedTierTable = consultationPage?.blocks.find(
  (block) => block.kind === "table" && block.caption === "Proposed England and Wales TPS member contribution tiers from 1 April 2027",
);
assert.deepEqual(proposedTierTable?.rows, [
  ["Up to £36,198.99", "7.4%"], ["£36,199 to £48,727.99", "8.7%"],
  ["£48,728 to £57,776.99", "9.7%"], ["£57,777 to £76,572.99", "10.3%"],
  ["£76,573 to £104,413.99", "11.4%"], ["£104,414 and above", "11.8%"],
], "consultation page must reproduce the published proposed tiers");
assert.match(consultationPage?.intro ?? "", /proposals, not current rules/, "consultation page must keep proposals separate from current calculator rules");

const partTimePage = calculatorPages.find((page) => page.slug === "part-time-teacher-pay-calculator");
const partTimeContent = partTimePage?.blocks.map((block) => [block.text ?? "", ...(block.rows ?? []).flat()].join(" ")).join(" ") ?? "";
assert.match(partTimeContent, /annualised actual pensionable earnings for that eligible employment/, "part-time TPS guidance must use actual pensionable earnings");
assert.match(partTimeContent, /TLR1 and TLR2 are now based on the share of the responsibility you undertake/, "part-time TLR guidance must use the 2026 responsibility-share rule");
assert.doesNotMatch(partTimeContent, /TLR and SEN allowances are pro-rated in the same proportion as salary/, "part-time guidance must not automatically pro-rate TLR");
assert.doesNotMatch(partTimeContent, /contribution rate is determined by your \*\*full-time equivalent\*\* salary/, "part-time TPS guidance must not use FTE as the tier basis");

const teacherPayCalculatorSource = fs.readFileSync(path.join(root, "components/calculators/TeacherPayCalculator.tsx"), "utf8");
assert.match(teacherPayCalculatorSource, /tlr: isScotland \? 0 : Number\(tlr\) \|\| 0/, "calculator must pass TLR separately from pro-rated allowances");
assert.match(teacherPayCalculatorSource, /not automatically pro-rated by FTE/, "calculator must explain the England TLR1\/2 rule");

for (const [region, expected] of Object.entries({
  england: [53586, 70275, 148829],
  fringe: [55060, 71759, 150301],
  "outer-london": [57837, 74530, 153042],
  "inner-london": [63709, 80411, 158863],
  wales: [54524, 71507, 151434],
  "northern-ireland": [51834, 67635, 143422],
})) {
  const spine = leadershipSpine(region);
  assert.equal(spine.length, 43, `${region} leadership point count`);
  assert.deepEqual([spine[0], spine[11], spine[42]], expected, `${region} selected official leadership points`);
}

assert.deepEqual(
  pointsForScale("main", "wales").map((point) => [point.id, point.salary]),
  [["C1", 34912], ["C2", 37717], ["C3", 40623], ["C4", 43821], ["C5", 48226], ["C6", 49995], ["C7", 51849], ["C8", 53760]],
  "Wales statutory Core Pay Scale values",
);
assert.equal(pointsForScale("leadership", "wales")[11]?.salary, 71507, "Wales L12");
assert.equal(pointsForScale("lead-practitioner", "wales")[17]?.salary, 83295, "Wales LP18");

assert.equal(resolvePayScaleId("upper", "wales"), "main");
assert.equal(resolvePayPointId("main", "wales", "U3"), "C8");
assert.equal(resolvePayPointId("main", "wales", "M6"), "C5");
assert.equal(pointsForScale("upper", "wales").length, 0);
assert.deepEqual(pointsForScale("main", "northern-ireland").map(({ id, salary }) => [id, salary]),
  [["M2", 32916], ["M3", 35185], ["M4", 37809], ["M5", 40700], ["M6", 43830]]);
assert.deepEqual(pointsForScale("upper", "northern-ireland").map(({ salary }) => salary), [47390, 49104, 50876]);
assert.equal(pointsForScale("unqualified", "northern-ireland").length, 0);
assert.equal(resolvePayPointId("main", "northern-ireland", "M1"), "M2");
assert.equal(resolvePayPointId("main", "northern-ireland", "M4"), "M4");
assert.equal(calculateTakeHome({ fteSalary: 43830, regime: "ruk", pensionRegion: "northern-ireland", fraction: 0.5 }).grossAnnual, 21915);
assert.equal(tpsRate(46940), 0.089);
assert.equal(tpsRate(48728), 0.099);

const scottishMain = pointsForScale("main", "scotland");
assert.deepEqual(
  scottishMain.map(({ id, salary }) => [id, salary]),
  [["0", 36159], ["1", 43383], ["2", 45843], ["3", 48504], ["4", 51582], ["5", 54453]],
  "Scotland's published points from 1 August 2026",
);
assert.equal(scottishMain[0].label, "Point 0 (Probationer)");
assert.deepEqual(availableScales("scotland"), [
  "main", "scotland-chartered", "scotland-lead", "scotland-principal", "scotland-head",
]);
assert.equal(pointsForScale("scotland-chartered", "scotland")[5]?.salary, 66759);
assert.equal(pointsForScale("scotland-lead", "scotland")[2]?.salary, 87810);
assert.equal(pointsForScale("scotland-principal", "scotland")[7]?.salary, 76617);
assert.equal(pointsForScale("scotland-head", "scotland")[18]?.salary, 124365);
assert.equal(pointsForScale("upper", "scotland").length, 0);
assert.equal(pointsForScale("scotland-chartered", "england").length, 0);

const oldScottishTopPoint = resolvePayPointId("main", "scotland", "M6");
assert.equal(oldScottishTopPoint, "5");
assert.equal(resolvePayPointId("main", "scotland", "M1"), "0");
assert.equal(resolvePayPointId("main", "england", "M6"), "M6");
const scottishPartTime = calculateTakeHome({
  fteSalary: scottishMain.find((point) => point.id === oldScottishTopPoint).salary,
  fraction: 0.5, regime: "scotland", pensionRegion: "scotland", inPension: true,
});
assert.equal(scottishPartTime.grossAnnual, 27226.5, "50% FTE at Scotland's point 5");
const scottishTable = payScalePages.find((page) => page.slug === "teacher-pay-scale-scotland")
  .blocks.find((block) => block.caption === "SNCT Main Grade Scale from 1 August 2026");
assert.deepEqual(scottishTable.rows[5], ["5", "£54,453", "£27,226.50"]);

const scottishFullTime = calculateTakeHome({
  fteSalary: 54453, fraction: 1, regime: "scotland", pensionRegion: "scotland", inPension: true,
});
assert.equal(scottishFullTime.grossAnnual, 54453, "Scottish base pay excludes separate allowances");
const scottishGuide = payScalePages.find((page) => page.slug === "teacher-pay-scale-scotland");
assert(scottishGuide.blocks.some((block) => block.kind === "p" && block.text.includes("£3,105 a year from 1 October 2026") && block.text.includes("not included in this calculator")));
assert(scottishGuide.sources.some((source) => source.label.includes("SNCT 26/112")));

assert.equal(SMP_STANDARD_WEEKLY_2026, 194.32, "2026/27 SMP standard weekly rate");
const maternityFull = calculateMaternityPay({
  annualSalary: 40941,
  burgundyBookApplies: true,
  hasOneYearTeachingService: true,
  has26WeeksCurrentEmployment: true,
});
assert.equal(maternityFull.route, "full-burgundy-smp", "full Burgundy Book route");
assert.equal(maternityFull.periods.length, 4, "full route period count");
assert.equal(maternityFull.periods[2].weeklyAmount, 587.98, "half pay plus SMP capped below full pay");
assert.equal(maternityFull.potentialHalfPayRepayment, 4723.96, "half-pay repayment estimate");

const maternitySmpOnly = calculateMaternityPay({
  annualSalary: 40941,
  burgundyBookApplies: true,
  hasOneYearTeachingService: false,
  has26WeeksCurrentEmployment: true,
});
assert.equal(maternitySmpOnly.route, "smp-only", "SMP-only route");
assert.equal(maternitySmpOnly.periods[0].weeklyAmount, 708.59, "first six SMP weeks at 90%");

const maternityMa = calculateMaternityPay({
  annualSalary: 40941,
  burgundyBookApplies: false,
  hasOneYearTeachingService: false,
  has26WeeksCurrentEmployment: false,
});
assert.equal(maternityMa.route, "ma-only", "Maternity Allowance route");
assert.equal(maternityMa.estimatedTotal, undefined, "do not guess Maternity Allowance");

const { weeklySsp2026, burgundyHalfPayWithSsp } = require(path.join(root, "lib/sick-pay.ts"));
approx(weeklySsp2026(100), 80, "SSP below old earnings minimum");
assert.equal(weeklySsp2026(154), 123.2);
assert.equal(weeklySsp2026(154.0625), 123.25);
assert.equal(weeklySsp2026(155), 123.25);
assert.equal(burgundyHalfPayWithSsp(100, 100), 100, "ordinary pay cap");
approx(burgundyHalfPayWithSsp(40941 / 52, 40941 / 52), 516.9134615, "100% FTE");
approx(burgundyHalfPayWithSsp(40941 / 104, 40941 / 104), 320.0817308, "50% FTE");
const sickPayPage = policyPages.find(({ slug }) => slug === "teacher-sick-pay");
const sickPayExample = sickPayPage?.blocks.find((block) => block.kind === "table" && block.caption?.startsWith("Illustrative gross weekly pay"));
assert.deepEqual(sickPayExample?.rows[2], ["Half pay plus eligible SSP", "£516.91", "£320.08"]);
assert.doesNotMatch(JSON.stringify(sickPayPage), /£194\/wk/);
assert.match(JSON.stringify(sickPayPage), /ordinary contractual full pay/);

const maternityPage = policyPages.find((page) => page.slug === "teacher-maternity-pay");
assert.equal(maternityPage?.calculator, "maternity", "maternity guide must retain the calculator on its existing URL");

const assistantHead = leadershipPages.find((page) => page.slug === "assistant-head-teacher-salary");
assert.ok(assistantHead, "assistant-head page exists");
const regionalTable = assistantHead.blocks.find(
  (block) => block.kind === "table" && block.caption === "Common assistant-head spine points by region, 2026/27",
);
assert.deepEqual(regionalTable?.rows, [
  ["L4", "£57,699", "£59,185", "£61,955", "£67,832"],
  ["L6", "£60,619", "£62,102", "£64,871", "£70,754"],
  ["L8", "£63,688", "£65,166", "£67,940", "£73,824"],
  ["L10", "£66,956", "£68,435", "£71,207", "£77,086"],
  ["L12", "£70,275", "£71,759", "£74,530", "£80,411"],
  ["L14", "£73,827", "£75,310", "£78,074", "£83,960"],
], "assistant-head regional table must match source data");

const englandLp = pointsForScale("lead-practitioner", "england");
assert.deepEqual(
  [englandLp[0], englandLp.at(-1)].map(({ id, salary, label }) => [id, salary, label]),
  [["LP1", 53847, "Range minimum"], ["LP17", 81861, "Range maximum"]],
  "England LP endpoints follow STPCD Table 10; saved LP IDs stay stable",
);
assert.equal(englandLp[8]?.id, "LP9");
assert.match(englandLp[8]?.label ?? "", /^Illustrative /);
assert.equal(pointsForScale("lead-practitioner", "wales")[0]?.salary, 54792);
assert.equal(calculateTakeHome({ fteSalary: 81861, fraction: 0.6 }).grossAnnual, 49116.6);
assert.equal(calculateTakeHome({ fteSalary: 81861 }).grossAnnual, 81861);
const lpPage = leadershipPages.find(({ slug }) => slug === "lead-practitioner-pay-scale");
const lpRanges = lpPage?.blocks.find((block) => block.kind === "table" && block.caption === "Lead practitioner national range 2026/27");
assert.deepEqual(lpRanges?.rows.at(-1), ["Wales", "£54,792", "£83,295"]);
assert.match(lpPage?.faq.find(({ question }) => question.includes("PPA"))?.answer ?? "", /do not apply/);
const pensionConsultation = pensionExtras2Pages.find(({ slug }) => slug === "teachers-pension-contribution-changes-2027");
assert.match(pensionConsultation?.intro ?? "", /consultation has closed/);
assert.doesNotMatch(fs.readFileSync(path.join(root, "components/PayAwardNotice.tsx"), "utf8"), /Order is due/);
console.log("Teacher-pay and maternity verification passed.");
