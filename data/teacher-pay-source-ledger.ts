/**
 * Authoritative sources for figures used in teacher-pay calculators and content.
 *
 * Keep factual data, calculator rules and page copy aligned to these records.
 * Do not infer a missing regional scale from England or interpolate pay points.
 */
export const teacherPaySources = {
  strb2026: {
    label: "STRB 36th Report 2026",
    url: "https://www.gov.uk/government/publications/school-teachers-review-body-36th-report-2026",
  },
  governmentResponse2026: {
    label: "Department for Education — Teacher Workforce statement (1 July 2026)",
    url: "https://questions-statements.parliament.uk/written-statements/detail/2026-07-01/hcws171",
  },
  stpcd: {
    label: "DfE — School teachers' pay and conditions",
    url: "https://www.gov.uk/government/publications/school-teachers-pay-and-conditions",
  },
  englandPayOrder2026: {
    label: "The School Teachers’ Pay and Conditions (England) Order 2026",
    url: "https://www.legislation.gov.uk/uksi/2026/1096/made",
    jurisdiction: "England schools covered by the STPCD",
    commenced: "2026-11-06",
    effectiveFrom: "2026-09-01",
    status: "in force",
    sourceChecked: "2026-12-09",
  },
  stpcdTlrPartTime2026: {
    label: "DfE — STPCD 2026, paragraph 20.6: part-time TLR1 and TLR2 payments",
    url: "https://assets.publishing.service.gov.uk/media/6ad21656dfa45fcb6753cb0b/School_teachers_pay_and_conditions_document_and_guidance_2026.pdf#page=28",
    jurisdiction: "England schools covered by the STPCD",
    effectiveFrom: "2026-09-01",
    status: "in force",
    sourceChecked: "2026-12-08",
    affectedPages: ["teacher-pay-calculator", "part-time-teacher-pay-calculator"],
  },
  neuEngland2026: {
    label: "NEU — Pay scales England (2026/27 advisory points)",
    url: "https://neu.org.uk/advice/your-rights-work/pay-advice/pay-scales/pay-scales-england",
  },
  tpsMemberContributions2026: {
    label: "Teachers' Pensions — member contribution tiers 2026/27",
    url: "https://www.teacherspensions.co.uk/employers/managing-members/contributions/calculating-contributions",
    jurisdiction: "England and Wales TPS eligible employments",
    effectiveFrom: "2026-04-01",
    status: "in force",
    sourceChecked: "2026-10-19",
  },
  studentLoanRepayment2026: {
    label: "HMRC — student loan and postgraduate loan repayment guidance for employers",
    url: "https://www.gov.uk/guidance/special-rules-for-student-loans",
    jurisdiction: "UK payroll",
    effectiveFrom: "2026-04-06",
    status: "in force",
    sourceChecked: "2026-10-19",
    affectedPages: ["teacher-pay-calculator", "teacher-take-home-pay", "student-loan-repayment-calculator"],
  },
  studentLoanMonthlyPayroll2026: {
    label: "HMRC — collection of student loans from 6 April 2026, section 3",
    url: "https://www.gov.uk/government/publications/payroll-technical-specifications-student-loans/collection-of-student-loans-from-6-april-2026#calculate-loan-deductions",
    jurisdiction: "UK payroll",
    effectiveFrom: "2026-04-06",
    effectiveTo: "2027-04-05",
    status: "in force",
    sourceChecked: "2026-12-30",
    affectedPages: ["student-loan-repayment-calculator"],
  },
  statutorySickPay2026: {
    label: "HMRC — Statutory Sick Pay manual calculation, 2026/27",
    url: "https://www.gov.uk/guidance/statutory-sick-pay-manually-calculate-your-employees-payments",
    jurisdiction: "Eligible UK employees; transitional rules for absences before 6 April 2026",
    effectiveFrom: "2026-04-06",
    effectiveTo: "2027-04-05",
    status: "in force",
    sourceChecked: "2026-12-23",
    weeklyMaximum: 123.25,
    earningsFraction: 0.8,
    affectedPages: ["teacher-sick-pay"],
  },
  tpsRegulationsConsultation2027: {
    label: "DfE — Teachers’ Pension Scheme regulations: 2027 proposed amendments",
    url: "https://www.gov.uk/government/consultations/teachers-pension-scheme-regulations-2027-proposed-amendments",
    jurisdiction: "England and Wales TPS",
    effectiveFrom: "proposed from 2027-04-01",
    status: "consultation closed; proposed, not current rules",
    sourceChecked: "2026-12-09",
    consultationOpened: "2026-08-07",
    consultationCloses: "2026-10-30T23:59:00+00:00",
    affectedPages: ["teachers-pension-contribution-changes-2027"],
  },
  tpsEmployerContributions2026: {
    label: "Teachers' Pensions — calculating contributions",
    url: "https://www.teacherspensions.co.uk/employers/managing-members/contributions/calculating-contributions",
    jurisdiction: "England and Wales TPS eligible employments",
    effectiveFrom: "2026-04-01",
    status: "in force",
    sourceChecked: "2026-10-19",
  },
  walesPayDocument2026: {
    label: "Welsh Government — School Teachers’ Pay and Conditions (Wales) Document 2026",
    url: "https://www.gov.wales/school-teachers-pay-and-conditions-wales-document-2026",
    jurisdiction: "Wales maintained schools",
    effectiveFrom: "2026-09-01",
    status: "in force from 20 November 2026",
  },
  niPayDetermination2026: {
    label: "Department of Education NI — DE Circular 2026/07",
    url: "https://www.education-ni.gov.uk/publications/circular-202607-teachers-pay-and-allowances-1-september-2025",
    jurisdiction: "Northern Ireland grant-aided schools",
    effectiveFrom: "2025-09-01",
    status: "latest published determination",
  },
  niPayCirculars: {
    label: "Department of Education NI — pay circulars",
    url: "https://www.education-ni.gov.uk/articles/pay-circulars",
  },
  snct: {
    label: "SNCT — Scottish Negotiating Committee for Teachers",
    url: "https://www.snct.org.uk/",
  },
  snctDistantIslands2026: {
    label: "SNCT 26/112 — Distant Islands Allowance",
    url: "https://www.snct.org.uk/library/3732/SNCT%2026-112%20-%20Distant%20Islands%20Allowance.pdf",
    jurisdiction: "Eligible teachers under SNCT Handbook Part 2, Appendix 2.5, paragraph 1.6",
    effectiveFrom: "2026-10-01",
    status: "in force",
    sourceChecked: "2026-12-16",
    annualRate: 3105,
    affectedPages: ["teacher-pay-scale-scotland"],
  },
  nasuwtWales: {
    label: "NASUWT — pay scales Wales",
    url: "https://www.nasuwt.org.uk/advice/pay-pensions/pay-scales/pay-scales-wales.html",
  },
} as const;

export const teacherPayDataStatus = {
  england2026: "The England Order came into force on 6 November 2026 and applies pay retrospectively from 1 September.",
  walesLeadership2026: "Use the point-by-point Welsh statutory leadership scale, never England's spine.",
  tps2026: "Member tiers apply from 1 April 2026 and use the annual salary rate for each eligible employment, including pro-rated pensionable earnings.",
} as const;
