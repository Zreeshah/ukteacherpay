// Current published pay scales by jurisdiction; see the source ledger.

export type Region =
  | "england"
  | "fringe"
  | "outer-london"
  | "inner-london"
  | "wales"
  | "scotland"
  | "northern-ireland";

export type ScaleId =
  | "main" | "upper" | "unqualified" | "leadership" | "lead-practitioner"
  | "scotland-chartered" | "scotland-lead" | "scotland-principal" | "scotland-head";

export const scotlandScaleSource = "https://www.snct.org.uk/wiki/details/part-2-appendix-2-1-revised-1125";

// SNCT Appendix 2.1, annual salaries effective 1 August 2026.
export const scotlandTeacherSpines = {
  main: [36159, 43383, 45843, 48504, 51582, 54453],
  "scotland-chartered": [56142, 58032, 59367, 61818, 64290, 66759],
  "scotland-lead": [61818, 78696, 87810],
  "scotland-principal": [59367, 61818, 64290, 66759, 69231, 71694, 74154, 76617],
  "scotland-head": [67332, 69402, 71694, 74154, 76617, 78696, 80985, 83268, 85530, 87810, 91605, 95328, 98904, 102435, 106224, 111078, 114942, 119649, 124365],
} satisfies Partial<Record<ScaleId, number[]>>;

export function availableScales(region: Region): ScaleId[] {
  if (region === "scotland") return Object.keys(scotlandTeacherSpines) as ScaleId[];
  return (["main", "upper", "unqualified", "lead-practitioner", "leadership"] as const)
    .filter((scale) => pointsForScale(scale, region).length > 0);
}

export function labelForScale(scale: ScaleId, region: Region): string {
  if (scale === "main" && region === "scotland") return "Main Grade Scale";
  if (scale === "main" && region === "wales") return "Core Pay Scale (C1–C8)";
  if (scale === "main" && region === "northern-ireland") return "Main Pay Scale (M2–M6)";
  if (scale === "upper" && region === "northern-ireland") return "Upper Pay Scale (UPS 1–3)";
  return scaleLabel[scale];
}

export function resolvePayScaleId(scale: ScaleId, region: Region): ScaleId {
  // Wales absorbed its old upper range into the Core Pay Scale.
  return region === "wales" && scale === "upper" ? "main" : scale;
}

// Old Scottish links used M1–M6 in order; M1 was the probationer/first
// position and M6 the top. Translate by position, not an England equivalence.
export function resolvePayPointId(scale: ScaleId, region: Region, id: string): string {
  if (region === "scotland" && scale === "main" && /^M[1-6]$/.test(id)) return String(Number(id.slice(1)) - 1);
  if (region === "northern-ireland" && scale === "main" && id === "M1") return "M2";
  if (region === "wales" && scale === "main") {
    if (/^M[2-6]$/.test(id)) return `C${Number(id.slice(1)) - 1}`;
    if (/^U[1-3]$/.test(id)) return `C${Number(id.slice(1)) + 5}`;
  }
  return id;
}

export const regionLabel: Record<Region, string> = {
  england: "England (excluding London)",
  fringe: "London Fringe",
  "outer-london": "Outer London",
  "inner-london": "Inner London",
  wales: "Wales",
  scotland: "Scotland",
  "northern-ireland": "Northern Ireland",
};

export const regionShort: Record<Region, string> = {
  england: "Rest of England",
  fringe: "Fringe",
  "outer-london": "Outer London",
  "inner-london": "Inner London",
  wales: "Wales",
  scotland: "Scotland",
  "northern-ireland": "N. Ireland",
};

export const scaleLabel: Record<ScaleId, string> = {
  main: "Main Pay Range",
  upper: "Upper Pay Range (U1–U3)",
  unqualified: "Unqualified Teacher Range",
  leadership: "Leadership Group (L1–L43)",
  "lead-practitioner": "Lead Practitioner Range",
  "scotland-chartered": "Chartered Teacher Spine",
  "scotland-lead": "Lead Teacher Spine",
  "scotland-principal": "Principal Teacher Spine",
  "scotland-head": "Depute Headteachers and Headteachers",
};

/** Wales STPC(W)D 2026, section 13.2, effective 1 September 2026. */
export const walesCoreRange = [34912, 37717, 40623, 43821, 48226, 49995, 51849, 53760];

/** NI DE Circular 2026/07, effective 1 September 2025. */
export const niPaySource = "https://www.education-ni.gov.uk/publications/circular-202607-teachers-pay-and-allowances-1-september-2025";
export const niUnqualifiedSource = "https://www.education-ni.gov.uk/publications/de-circular-202307-engagement-unqualified-teachers-grant-aided-schools";

/** Main Pay Range in England and NI; Wales uses the separate Core Pay Scale. */
export const mainRange: Record<Region, number[]> = {
  england: [34069, 36042, 38400, 40941, 43529, 46940],
  fringe: [35602, 37647, 39979, 42513, 45070, 48479],
  "outer-london": [39196, 41246, 43403, 45673, 48438, 52241],
  "inner-london": [41729, 43713, 45787, 47961, 50666, 54131],
  wales: [],
  scotland: scotlandTeacherSpines.main,
  "northern-ireland": [32916, 35185, 37809, 40700, 43830],
};

/** Upper Pay Range — points U1..U3 */
export const upperRange: Record<Region, number[]> = {
  england: [49134, 50956, 52835],
  fringe: [50625, 52442, 54328],
  "outer-london": [54047, 56047, 58120],
  "inner-london": [59650, 62581, 64684],
  wales: [],
  scotland: [], // The separate Scottish Chartered Teacher spine is not an Upper Pay Range.
  "northern-ireland": [47390, 49104, 50876],
};

/** Unqualified Teacher Range — points 1..6 */
export const unqualifiedRange: Record<Region, number[]> = {
  england: [23732, 26075, 28758, 31124, 33811, 36494],
  fringe: [24909, 27589, 30272, 32636, 35321, 38004],
  "outer-london": [27727, 30412, 33094, 35465, 38146, 40831],
  "inner-london": [29336, 32018, 34702, 37068, 39747, 42429],
  wales: [23820, 26589, 29358, 32126, 34900, 37669],
  scotland: [],
  "northern-ireland": [], // Grant-aided schools cannot engage unqualified teachers (DE Circular 2023/07).,
};

export interface PayRange {
  min: number;
  max: number;
}

/** Leadership Group spine endpoints (L1 and L43) */
export const leadershipRange: Partial<Record<Region, PayRange>> = {
  england: { min: 53586, max: 148829 },
  fringe: { min: 55060, max: 150301 },
  "outer-london": { min: 57837, max: 153042 },
  "inner-london": { min: 63709, max: 158863 },
  wales: { min: 54524, max: 151434 },
  "northern-ireland": { min: 51834, max: 143422 },
};

export const leadPractitionerRange: Partial<Record<Region, PayRange>> = {
  england: { min: 53847, max: 81861 },
  fringe: { min: 55332, max: 83347 },
  "outer-london": { min: 58120, max: 86136 },
  "inner-london": { min: 64024, max: 92043 },
  wales: { min: 54792, max: 83295 },
};

export const LEADERSHIP_POINTS = 43;

/**
 * Published leadership points by jurisdiction, including NI Circular 2026/07.
 * The school pay policy still determines the individual school
 * range, but calculators must use published point values.
 */
const leadershipPoints: Partial<Record<Region, number[]>> = {
  england: [53586, 54927, 56298, 57699, 59137, 60619, 62251, 63688, 65278, 66956, 68691, 70275, 72032, 73827, 75664, 77676, 79460, 81457, 83478, 85547, 87664, 89842, 92065, 94349, 96694, 99086, 101540, 104059, 106637, 109291, 111990, 114774, 117624, 120532, 123528, 126587, 129733, 132943, 136184, 139581, 143069, 146653, 148829],
  fringe: [55060, 56404, 57776, 59185, 60624, 62102, 63738, 65166, 66758, 68435, 70169, 71759, 73517, 75310, 77141, 79158, 80953, 82939, 84957, 87036, 89153, 91326, 93545, 95836, 98174, 100571, 103021, 105536, 108119, 110764, 113475, 116260, 119111, 122018, 125014, 128068, 131218, 134426, 137662, 141070, 144551, 148138, 150301],
  "outer-london": [57837, 59182, 60545, 61955, 63393, 64871, 66509, 67940, 69529, 71207, 72940, 74530, 76288, 78074, 79912, 81928, 83715, 85715, 87736, 89801, 91921, 94088, 96314, 98602, 100945, 103335, 105791, 108311, 110884, 113539, 116247, 119021, 121880, 124786, 127778, 130834, 133988, 137197, 140432, 143839, 147322, 150901, 153042],
  "inner-london": [63709, 65057, 66434, 67832, 69278, 70754, 72390, 73824, 75409, 77086, 78820, 80411, 82164, 83960, 85790, 87811, 89596, 91594, 93612, 95683, 97799, 99975, 102193, 104485, 106824, 109215, 111668, 114189, 116772, 119421, 122125, 124902, 127759, 130666, 133661, 136716, 139871, 143074, 146313, 149719, 153209, 156785, 158863],
  wales: [54524, 55887, 57283, 58709, 60171, 61683, 63340, 64804, 66421, 68126, 69895, 71507, 73293, 75120, 76988, 79037, 80851, 82883, 84940, 87044, 89200, 91414, 93677, 96001, 98386, 100820, 103318, 105880, 108502, 111203, 113951, 116782, 119683, 122642, 125691, 128802, 132004, 135271, 138568, 142024, 145573, 149220, 151434],
  "northern-ireland": [51834, 53104, 54403, 55728, 57089, 58491, 60038, 61398, 62903, 64490, 66135, 67635, 69300, 70998, 72738, 74642, 76331, 78223, 80136, 82096, 84099, 86160, 88269, 90427, 92648, 94913, 97238, 99622, 102064, 104574, 107133, 109768, 112467, 115221, 118058, 120954, 123934, 126971, 130040, 133259, 136559, 139951, 143422],
};

export function leadershipSpine(region: Region): number[] {
  return leadershipPoints[region] ?? [];
}

/** Published Wales 2026/27 lead-practitioner points; England publishes a range only. */
const leadPractitionerPoints: Partial<Record<Region, number[]>> = {
  wales: [54792, 56166, 57567, 58999, 60467, 61986, 63655, 65121, 66748, 68464, 70240, 71858, 73653, 75490, 77369, 79425, 81248, 83295],
};

/** Allowances 2026/27 */
export const allowances = {
  tlr1: { min: 10531, max: 17819 },
  tlr2: { min: 3651, max: 8913 },
  tlr3: { min: 727, max: 3600 },
  sen: { min: 2885, max: 5690 },
};

export const payAward2026 = 0.035;
export const payAward2027 = 0.03;

/** England STPCD 2026, Annex 5: advisory points from September 2027, not current rates. */
export const mainRange2027: Record<Region, number[]> = {
  england: [35092, 37124, 39552, 42170, 44835, 48349],
  fringe: [36671, 38777, 41179, 43789, 46423, 49934],
  "outer-london": [40372, 42484, 44706, 47044, 49892, 53809],
  "inner-london": [42981, 45025, 47161, 49400, 52186, 55755],
  wales: [], scotland: [], "northern-ireland": [],
};

export const upperRange2027: Record<Region, number[]> = {
  england: [50609, 52485, 54421],
  fringe: [52144, 54016, 55958],
  "outer-london": [55669, 57729, 59864],
  "inner-london": [61440, 64459, 66625],
  wales: [], scotland: [], "northern-ireland": [],
};

export const unqualifiedRange2027: Record<Region, number[]> = {
  england: [24444, 26858, 29621, 32058, 34826, 37589],
  fringe: [25657, 28417, 31181, 33616, 36381, 39145],
  "outer-london": [28559, 31325, 34087, 36529, 39291, 42056],
  "inner-london": [30217, 32979, 35744, 38181, 40940, 43702],
  wales: [], scotland: [], "northern-ireland": [],
};

export interface PayPoint {
  id: string;
  label: string;
  scale: ScaleId;
  region: Region;
  salary: number;
}

export function pointsForScale(scale: ScaleId, region: Region): PayPoint[] {
  const make = (arr: number[], prefix: string, startAt = 1): PayPoint[] =>
    arr.map((salary, i) => ({
      id: `${prefix}${i + startAt}`,
      label: `${prefix}${i + startAt}`,
      scale,
      region,
      salary,
    }));

  if (region === "scotland") {
    if (!(scale in scotlandTeacherSpines)) return [];
    const salaries = scotlandTeacherSpines[scale as keyof typeof scotlandTeacherSpines];
    return salaries.map((salary, i) => {
      const point = scale === "main" ? i : i + 1;
      return { id: String(point), label: scale === "main" && point === 0 ? "Point 0 (Probationer)" : `Point ${point}`, scale, region, salary };
    });
  }

  switch (scale) {
    case "scotland-chartered":
    case "scotland-lead":
    case "scotland-principal":
    case "scotland-head":
      return [];
    case "main":
      if (region === "wales") return make(walesCoreRange, "C");
      return make(mainRange[region], "M", region === "northern-ireland" ? 2 : 1);
    case "upper": {
      const upperPoints = make(upperRange[region], "U");
      return region === "northern-ireland" ? upperPoints.map((point, i) => ({ ...point, label: `UPS ${i + 1}` })) : upperPoints;
    }
    case "unqualified":
      return make(unqualifiedRange[region] ?? [], "UQ");
    case "leadership":
      return leadershipSpine(region).map((salary, i) => ({
        id: `L${i + 1}`,
        label: `L${i + 1}`,
        scale,
        region,
        salary,
      }));
    case "lead-practitioner": {
      const publishedPoints = leadPractitionerPoints[region];
      if (publishedPoints) return make(publishedPoints, "LP");
      const range = leadPractitionerRange[region];
      if (!range) return [];
      const steps = 17;
      const ratio = Math.pow(range.max / range.min, 1 / (steps - 1));
      return Array.from({ length: steps }, (_, i) => ({
        id: `LP${i + 1}`,
        label: i === 0 ? "Range minimum" : i === steps - 1 ? "Range maximum" : `Illustrative LP${i + 1}`,
        scale,
        region,
        salary: Math.round(range.min * Math.pow(ratio, i)),
      }));
    }
  }
}

export const englandRegions: Region[] = [
  "england",
  "fringe",
  "outer-london",
  "inner-london",
];

export const allRegions: Region[] = [
  "england",
  "fringe",
  "outer-london",
  "inner-london",
  "wales",
  "scotland",
  "northern-ireland",
];
