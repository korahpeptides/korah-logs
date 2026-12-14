
const SCHEDULE_TABLE = [
    ["5-Amino-1MQ", "AM", "Daily", "8–12 wks on / 4–6 off", "AM", "Daily", "8 wks", "001"],
    ["ACE-031", "AM fasted", "q14d", "2 doses / 28d", "AM fasted", "2 doses/28d", "2 doses / 28d", "000"],
    ["Adalank", "", "1x daily (morning)", "2–4 wk cycles"],
    [
      "Adamax",
      "AM",
      "Daily",
      "4-8 wks on / 4 wks off",
      "AM",
      "per protocol",
      "4-8 wks on / 4 wks off",
      "000",
    ],
    ["Adipotide (Prohibitin-TP01)", "", "Once daily", "Experimental / caution"],
    ["AHK-Cu (Copper Tripeptide-3)", "", "Once or twice daily", "Ongoing (topical)"],
    ["AICAR", "AM fasted", "Daily × 14d", "14 days; 2×/yr"],
    [
      "AOD-9604",
      "AM fasted",
      "5 on / 2 off",
      "4-8 wks on / 4 wks off",
      "AM fasted",
      "5 on / 2 off",
      "8–12 wks",
      "001",
    ],
    ["ARA-290", "AM", "Daily", "28-day cycles", "AM", "Daily", "8 wks", "001"],
    ["Argireline", "", "1-2x / day", "", "", "1-2x/d", "", "000"],
    ["Bioglutide", "", "Once daily", "Titrate · ongoing"],
    ["BPC-157", "AM / PM", "Daily or 2x/day", "8–12 wks"],
    ["BPC-157/TB-500 Blend", "AM / PM", "Daily", "8–12 wks"],
    ["Bromantane (Ladasten)", "", "Once daily in the morning", "2–4 wks on / 1–2 off"],
    ["Cagrilintide", "AM", "1× / week", "q4wk titration; target wk 17+", "AM", "1× / week", "8 wks", "001"],
    ["Cardiogen", "", "Every 3-7 days", "1 mo on / 2 off · 2–3×/yr"],
    [
      "Cartalax",
      "AM / PM",
      "Daily",
      "30 days · 1 mo on / 2 off · 2-3x/yr",
      "AM / PM",
      "Daily with meals",
      "30 days · 1 mo on / 2 off · 2-3x/yr",
      "000",
    ],
    ["Cerebrolysin", "AM", "Daily", "10-20 day cycles", "AM", "Daily", "10-20 days", "000"],
    ["CJC-1295 (DAC)", "AM", "1x / week", "8-12 wks", "AM", "1x/wk", "8-12 wks", "000"],
    ["CJC-1295 no-DAC", "PM fasted", "5 on / 2 off", "8–12 wks"],
    ["Cortagen", "", "Daily", "20 days"],
    ["Cortexin", "AM / PM", "Daily", "10 days", "AM/PM", "Daily", "10 days", "000"],
    ["Cyclic Glycine-Proline", "", "1x daily", "Ongoing / 8–12 wk blocks"],
    ["Dihexa", "AM + PM", "2x / day", "≤6 wks", "AM+PM", "2x/d", "≤6 wks", "000"],
    ["DSIP", "1–3h before bed", "5 on / 2 off", "8 wks"],
    ["Eloralintide", "", "Once weekly", "Weekly titration · ongoing"],
    ["Epitalon", "PM", "Daily", "10–20 days, 3x/yr"],
    ["FGL(L)", "", "4-6x / wk", "5 on / 2 off", "", "4-6x/wk", "5 on/2 off", "000"],
    [
      "Follistatin 344",
      "30 min pre-workout IM",
      "Daily (community) / training days (verified)",
      "2-4 wks (community) / 8 wks (verified)",
      "30 min pre-workout IM",
      "Training days",
      "8 wks",
      "011",
    ],
    ["FOXO4-DRI", "AM", "every other day", "1-2 wk cycles", "AM", "5 on / 2 off", "2 wks, 2–3x/yr", "011"],
    ["Frag 176-191", "AM fasted (1h pre-food)", "Daily", "", "AM fasted", "Daily", "", "000"],
    ["GHK-Cu", "AM", "Daily", "6–8 wks"],
    ["GHRP-2", "AM / pre-bed", "1-3x / day", "8-12 wks", "AM/pre-bed", "1-3x/d", "8-12 wks", "000"],
    ["GHRP-6", "AM / pre-bed", "1-3x / day", "8-12 wks", "AM/pre-bed", "1-3x/d", "8-12 wks", "000"],
    ["GHRP-6 + CJC-1295 No DAC", "AM / pre-workout / pre-bed (fasted)", "2-3× / day", "8-12 wks"],
    ["GLOW (GHK-Cu + BPC-157 + TB-500)", "", "Daily", "4-6 wks (healing) / 8-16 wks (anti-aging)"],
    ["Glutathione", "", "1-2x weekly", "Ongoing (1–2×/wk)"],
    ["Gonadorelin", "AM (or AM + PM)", "1-2× / day", "Continuous alongside TRT"],
    ["HCG", "AM", "2–3x / week", "As needed"],
    ["Hexarelin", "AM", "Daily", "5 on / 2 off", "AM", "Daily", "5 on/2 off", "000"],
    ["HGH / Somatropin", "", "Once daily", "Long-cycle / ongoing"],
    ["HMG", "AM", "3x / week", "As needed"],
    ["Humanin", "", "Daily", "30 days"],
    ["IGF-1 DES", "Pre- or post-workout", "1× / day, training days", "4-6 wks on / 4-6 off"],
    [
      "IGF-1 LR3",
      "AM",
      "10 days straight",
      "4wk on / 2 off (sustainable) OR 10-14d / 4wks off (aggressive)",
      "AM",
      "10 days straight",
      "10d on / 4 wks off",
      "001",
    ],
    ["Ipamorelin", "AM/PM fasted", "5 on / 2 off", "8–12 wks"],
    ["Ipamorelin + CJC-1295", "AM/PM fasted", "5 on / 2 off", "8–12 wks"],
    [
      "Kisspeptin-10",
      "AM fasted (community) / bed (HW)",
      "3-5x / week",
      "4wk on / 4 off (community) · 30/30 (HW)",
      "Before bed",
      "Daily",
      "30 on / 30 off",
      "111",
    ],
    ["KLOW (KPV + GHK-Cu + BPC-157 + TB-500)", "", "Daily", "4-6 wks (healing) / 6-8 wks (gut)"],
    ["KPV", "AM", "5 on / 2 off", "8 wks"],
    ["L-Carnitine", "AM", "Daily", "As needed"],
    ["Lipo-C", "", "1x weekly", "Ongoing (weekly, fat-loss phase)"],
    ["Liraglutide", "AM", "1x / day", "titrate", "AM", "1x/d", "titrate", "000"],
    ["Livagen", "", "", "1 mo on / 2 off · 2–3×/yr"],
    [
      "LL-37",
      "AM",
      "Daily",
      "2-3 wk cycles (community) / 50d (HW)",
      "AM",
      "Daily",
      "50 days, 4 wks off",
      "001",
    ],
    ["Matrixyl", "", "", ""],
    ["Mazdutide", "AM", "1x / week", "q4wk titration", "AM", "1x/wk", "titrate", "000"],
    ["Melanotan I", "", "2x daily", "8 wks"],
    ["Melanotan II", "", "Daily", "Load → maintain"],
    ["Methylene Blue", "AM", "Daily / 5-on-2-off", "8-12 wks"],
    ["MGF", "Immediately post-workout", "2-3× / wk (training days)", "4-6 wks"],
    ["MK-677 (Ibutamoren)", "AM + PM", "2x / day", "8-16 wks", "AM+PM", "2x/d", "8-16 wks", "000"],
    [
      "MOTS-c",
      "AM / pre-workout",
      "2x / week (community) · 3x/wk also cited",
      "5mg 2x/wk x4-6wk -> 5mg 1x/wk x4wk -> break",
      "AM / pre-workout",
      "3x / week",
      "4–8 wks",
      "011",
    ],
    ["NA Semax Amidate", "", "1x daily", "2–4 wk cycles"],
    ["NAD+", "AM", "2–3x / week", "Ongoing"],
    ["Omberacetam (Noopept)", "", "1-2 times daily", "4–8 wks, cycled"],
    ["Orforglipron (Foundayo)", "", "Once daily, any time", "q4wk titration · ongoing"],
    ["Ovagen", "", "", "1 mo on / 2 off · 2–3×/yr"],
    ["Oxytocin", "As needed", "As needed", "As needed"],
    ["P21", "AM", "3–4x / week", "8 wks"],
    ["PE-22-28", "AM", "3–4x / week", "8 wks"],
    ["PEG-MGF", "Post-workout", "Training days", "Caution", "post-WO", "Training", "Caution", "000"],
    ["Pinealon", "", "Daily", "30 days"],
    ["PNC-27", "", "3x / day", "6 wks", "", "3x/day", "6 wks", "000"],
    ["Prostamax", "", "Once daily", "1 mo on / 2 off · 2–3×/yr"],
    [
      "PT-141",
      "2–4h pre-activity",
      "1 dose / 24h · max 8 / month",
      "<=3x / week",
      "2–4h pre-activity",
      "As needed",
      "<=3x / week",
      "000",
    ],
    [
      "Retatrutide",
      "AM",
      "1× / wk (HW microdose 3–4×)",
      "q4wk titration · until goal",
      "AM",
      "1–4x / week",
      "Until goal",
      "000",
    ],
    ["Selank", "AM", "Daily (community) / 2-3x/wk (verified)", "8 wks", "AM", "2–3x / week", "8 wks", "010"],
    ["Semaglutide", "AM", "1x / week", "Until goal"],
    ["Semax", "AM", "Daily (community) / 2-3x/wk (verified)", "8 wks", "AM", "2–3x / week", "8 wks", "010"],
    ["Sermorelin", "PM before bed", "Mon–Fri", "8–12 wks"],
    ["SLU-PP-332", "AM", "1-2x / day", "New", "AM", "1-2x/d", "New", "000"],
    ["Snap-8", "", "1-2x / day", "", "", "1-2x/d", "", "000"],
    ["SS-31", "AM", "Daily", "8 wks (28-day blocks)", "AM", "Daily", "8 wks", "000"],
    ["Survodutide", "", "Once weekly with 4-week intervals", "q4wk titration (24-wk ramp) · ongoing"],
    ["TB-500", "AM", "Daily or 2x/week", "6–8 wks"],
    [
      "TB4-Frag (β4 1-4)",
      "AM / Mid",
      "Daily",
      "Targeted repair",
      "AM/Mid",
      "Daily",
      "Targeted repair",
      "000",
    ],
    [
      "TB4-Frag (β4 17-23)",
      "AM / Mid",
      "Daily",
      "Targeted repair",
      "AM/Mid",
      "Daily",
      "Targeted repair",
      "000",
    ],
    ["Tesam. + Ipam. Blend", "AM/PM fasted", "5 on / 2 off", "8–12 wks"],
    ["Tesamorelin", "AM fasted", "5 on / 2 off", "8–12 wks"],
    ["Tesofensine", "Early AM", "Daily", "Caution"],
    ["Testagen", "", "Once daily", "1 mo on / 2 off · 2–3×/yr"],
    ["Testosterone", "", "Weekly or split 2x/week", "Ongoing (continuous)"],
    ["Thyamlin / Thymogen", "PM", "Daily", "20 days, 3x/yr"],
    ["Thymalin", "AM / PM", "Daily", "5-10 day cycles", "AM/PM", "Daily", "5-10 days", "000"],
    ["Thymosin alpha-1", "AM", "2–5x / week", "8–12 wks"],
    ["Thymosin Beta-4", "", "", ""],
    ["Thymulin", "AM fasted", "Daily × 20d", "Up to 20 days"],
    ["Tirzepatide", "AM", "1–3x / week", "Until goal"],
    ["Vesugen", "", "Once daily for 2 months", "1 mo on / 2 off · 2–3×/yr"],
    ["VIP", "AM / PM", "Daily", "2-4 wks (short) / 3-6 mo (long)", "AM / PM", "Daily", "8 wks", "001"],
  ],
  scheduleRowsByKey = new Map(SCHEDULE_TABLE.map((e) => [nameKey(e[0]), e])),
  SCHEDULE_ALIASES = { kisspeptin: "kisspeptin10", trt: "testosterone", cjc1295withdac: "cjc1295dac" },
  scheduleRowFor = (e) => {
    const t = canonicalKey(e);
    return scheduleRowsByKey.get(t) || scheduleRowsByKey.get(SCHEDULE_ALIASES[t]) || null;
  };
function scheduleCell(e) {
  const t = scheduleRowFor(e);
  if (!t) return "—";
  const n = !!ui.schedAlt && t.length > 4,
    a = n ? 4 : 1,
    s = n ? 1 : 4,
    o = t.length > 4 ? t[7] : "000",
    i = (e, i) => {
      const l = t[a + e];
      if (!l) return "";
      const d = "1" === o[e],
        r = n && l !== t[s + e];
      return `<div class="${i}${d ? " schflag" : ""}${r ? " schchg" : ""}"${d && !n ? ` title="Source Comparison: ${esc(t[s + e])}"` : ""}>${esc(l)}${r ? `<span class="was">Quick Reference: ${esc(t[s + e])}</span>` : ""}</div>`;
    };
  return i(1, "schf") + i(0, "scht") + i(2, "schc") || "—";
}
function scheduleSummary() {
  const e = SCHEDULE_TABLE.filter((e) => e.length > 4).length,
    t = appData.compounds.length,
    n = appData.compounds.filter((e) => {
      const t = scheduleRowFor(e.name);
      return t && t.length > 4;
    }).length,
    a = t
      ? n
        ? ` ${n} of your ${t} differ.`
        : ` None of your ${t} differ, so Yours looks the same either way.`
      : "";
  return ui.schedAlt
    ? `Showing the Source Comparison tab. Highlighted lines differ from Quick Reference, which is shown under each one. ${e} of ${SCHEDULE_TABLE.length} library compounds differ.${a}`
    : `Showing the Quick Reference tab. Press Alternative to see the Source Comparison tab instead: ${e} of ${SCHEDULE_TABLE.length} library compounds differ.${a} An amber dot marks a line where the two really disagree.`;
}
const scheduleTd = (e) => `<td class="sch" data-schn="${esc(e)}">${scheduleCell(e)}</td>`;
function compoundNameCell(e) {
  const t = String(e || "").trim(),
    n = aliasesByKey.get(nameKey(t));
  if (n && n.length) return `<b>${esc(t)}</b><span class="nm2">${esc(n.join(" · "))}</span>`;
  let a = t.match(/^(.+?)\s+\/\s+(.+)$/);
  return a
    ? `<b>${esc(a[1])}</b><span class="nm2">${esc(a[2])}</span>`
    : ((a = t.match(/^(.+?)\s+(\(.+\))$/)),
      a
        ? `<b>${esc(a[1])}</b><span class="nm2">${esc(a[2])}</span>`
        : ((a = t.match(/^(.+?)\s+((?:w|with|\+)\s+.+)$/i)),
          a ? `<b>${esc(a[1])}</b><span class="nm2">${esc(a[2])}</span>` : `<b>${esc(t)}</b>`));
}
const ROUTE_SUBQ = ["SubQ"],
  ROUTE_IM = ["IM"],
  ROUTE_BOTH = ["SubQ", "IM"],
  NOTE_NAVEL = "At least 5 cm (2 in) from the navel.",
  NOTE_BELOW_RIBS = "Below the ribs, and at least 5 cm (2 in) from the navel.",
  NOTE_THIGH = "Front and outer thigh only.",
  NOTE_UPPER_THIGH = "Upper third, front and outer thigh only. Keep well clear of the groin.",
  NOTE_LOWER_THIGH = "Lower third, front and outer thigh only. Keep well above the kneecap.",
  NOTE_SHOULDER_BLADE = "Over the shoulder-blade area. You can’t see or pinch it yourself — needs a second person.",
  NOTE_FLANK = "Only the fleshy area just above the buttock, well off the spine.",
  NOTE_GLUTE = "Upper outer quarter only.",
  SITES = [
    ["fdl", "Left Side Deltoid", "front", 53, 183, ROUTE_IM, ""],
    ["fdr", "Right Side Deltoid", "front", 253, 183, ROUTE_IM, ""],
    ["fdfl", "Left Front Deltoid", "front", 81, 176, ROUTE_IM, ""],
    ["fdfr", "Right Front Deltoid", "front", 225, 176, ROUTE_IM, ""],
    ["ful", "Left Inner Upper Abdomen", "front", 121, 262, ROUTE_SUBQ, NOTE_BELOW_RIBS],
    ["fur", "Right Inner Upper Abdomen", "front", 185, 262, ROUTE_SUBQ, NOTE_BELOW_RIBS],
    ["fuol", "Left Outer Upper Abdomen", "front", 95, 262, ROUTE_SUBQ, NOTE_BELOW_RIBS],
    ["fuor", "Right Outer Upper Abdomen", "front", 211, 262, ROUTE_SUBQ, NOTE_BELOW_RIBS],
    ["fal", "Left Inner Abdomen", "front", 121, 301, ROUTE_SUBQ, NOTE_NAVEL],
    ["far", "Right Inner Abdomen", "front", 185, 301, ROUTE_SUBQ, NOTE_NAVEL],
    ["faol", "Left Outer Abdomen", "front", 95, 301, ROUTE_SUBQ, NOTE_NAVEL],
    ["faor", "Right Outer Abdomen", "front", 211, 301, ROUTE_SUBQ, NOTE_NAVEL],
    ["fll", "Left Inner Lower Abdomen", "front", 121, 352, ROUTE_SUBQ, NOTE_NAVEL],
    ["flr", "Right Inner Lower Abdomen", "front", 185, 352, ROUTE_SUBQ, NOTE_NAVEL],
    ["flol", "Left Outer Lower Abdomen", "front", 95, 352, ROUTE_SUBQ, NOTE_NAVEL],
    ["flor", "Right Outer Lower Abdomen", "front", 211, 352, ROUTE_SUBQ, NOTE_NAVEL],
    ["fhil", "Left Inner Love Handle", "front", 115, 327, ROUTE_SUBQ, ""],
    ["fhir", "Right Inner Love Handle", "front", 191, 327, ROUTE_SUBQ, ""],
    ["fhl", "Left Outer Love Handle", "front", 89, 327, ROUTE_SUBQ, ""],
    ["fhr", "Right Outer Love Handle", "front", 217, 327, ROUTE_SUBQ, ""],
    ["ftul", "Left Upper Thigh", "front", 103, 422, ROUTE_SUBQ, NOTE_UPPER_THIGH],
    ["ftur", "Right Upper Thigh", "front", 203, 422, ROUTE_SUBQ, NOTE_UPPER_THIGH],
    ["ftl", "Left Mid Thigh", "front", 100, 470, ROUTE_SUBQ, NOTE_THIGH],
    ["ftr", "Right Mid Thigh", "front", 206, 470, ROUTE_SUBQ, NOTE_THIGH],
    ["ftdl", "Left Lower Thigh", "front", 108, 518, ROUTE_SUBQ, NOTE_LOWER_THIGH],
    ["ftdr", "Right Lower Thigh", "front", 198, 518, ROUTE_SUBQ, NOTE_LOWER_THIGH],
    ["bdrl", "Left Back Deltoid", "back", 66, 181, ROUTE_IM, ""],
    ["bdrr", "Right Back Deltoid", "back", 240, 181, ROUTE_IM, ""],
    ["bul", "Left Upper Back", "back", 118, 222, ROUTE_SUBQ, NOTE_SHOULDER_BLADE],
    ["bur", "Right Upper Back", "back", 188, 222, ROUTE_SUBQ, NOTE_SHOULDER_BLADE],
    ["btl", "Left Tricep", "back", 48, 280, ROUTE_SUBQ, ""],
    ["btr", "Right Tricep", "back", 258, 280, ROUTE_SUBQ, ""],
    ["bll", "Left Lower Back", "back", 114, 305, ROUTE_SUBQ, NOTE_FLANK],
    ["blr", "Right Lower Back", "back", 192, 305, ROUTE_SUBQ, NOTE_FLANK],
    ["bvl", "Left Ventrogluteal", "back", 91, 342, ROUTE_IM, ""],
    ["bvr", "Right Ventrogluteal", "back", 215, 342, ROUTE_IM, ""],
    ["bgl", "Left Glute", "back", 106, 368, ROUTE_BOTH, NOTE_GLUTE],
    ["bgr", "Right Glute", "back", 200, 368, ROUTE_BOTH, NOTE_GLUTE],
  ],
  SITE_RENAMES = { bdl: "bdrl", bdr: "bdrr", bfl: "fhl", bfr: "fhr" },
  OLD_SITE_NAMES = {
    fbl: "Left Bicep",
    fbr: "Right Bicep",
    ffl: "Left Forearm",
    ffr: "Right Forearm",
    bhl: "Left Hamstring",
    bhr: "Right Hamstring",
  };
function migrateSites() {
  let e = 0;
  for (const t of appData.logs || []) t.site && SITE_RENAMES[t.site] && ((t.site = SITE_RENAMES[t.site]), e++);
  return e;
}
const siteById = (e) => SITES.find((t) => t[0] === e),
  siteName = (e) => {
    const t = siteById(e);
    return t ? t[1] : OLD_SITE_NAMES[e] || "";
  },
  siteNote = (e) => {
    const t = siteById(e);
    return t ? t[6] : "";
  },
  siteRoutes = (e) => {
    const t = siteById(e);
    return t ? t[5] : [];
  },
  ROUTES = ["SubQ", "IM"];
function siteLabel(e) {
  if (!e.site) return "";
  const t = siteName(e.site);
  return e.route && siteRoutes(e.site).length > 1 ? `${t} (${e.route})` : t;
}
const pad2 = (e) => String(e).padStart(2, "0"),
  isoDate = (e) => `${e.getFullYear()}-${pad2(e.getMonth() + 1)}-${pad2(e.getDate())}`,
  parseDate = (e) => {
    const [t, n, a] = String(e).split("-").map(Number);
    return new Date(t, n - 1, a);
  },
  todayIso = () => isoDate(new Date());
function addDays(e, t) {
  const n = parseDate(e);
  return (n.setDate(n.getDate() + t), isoDate(n));
}
function daysBetween(e, t) {
  return Math.round((parseDate(t) - parseDate(e)) / 864e5);
}
function shortDate(e) {
  return parseDate(e).toLocaleDateString(void 0, { month: "short", day: "numeric" });
}
function shortDateYear(e) {
  return parseDate(e).toLocaleDateString(void 0, { month: "short", day: "numeric", year: "numeric" });
}
function longDate(e) {
  return parseDate(e).toLocaleDateString(void 0, { weekday: "long", month: "long", day: "numeric" });
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"];
function fullDate(e) {
  const t = parseDate(e);
  return `${MONTHS[t.getMonth()]} ${t.getDate()}, ${t.getFullYear()}`;
}
function clockTime(e) {
  return "24" === appData.settings.clock
    ? `${pad2(e.getHours())}:${pad2(e.getMinutes())}`
    : e.toLocaleTimeString(void 0, { hour: "numeric", minute: "2-digit" });
}
function relativeDay(e) {
  const t = daysBetween(todayIso(), e);
  return 0 === t
    ? "Today"
    : 1 === t
      ? "Tomorrow"
      : -1 === t
        ? "Yesterday"
        : parseDate(e).toLocaleDateString(void 0, { weekday: "short", month: "short", day: "numeric" });
}
function splitTime(e) {
  if (!e) return null;
  const [t, n] = String(e).split(":").map(Number);
  if (!isFinite(t)) return null;
  if ("24" === appData.settings.clock) return { t: `${pad2(t)}:${pad2(n || 0)}`, ap: "" };
  const a = t < 12 ? "AM" : "PM";
  return { t: `${t % 12 == 0 ? 12 : t % 12}:${pad2(n || 0)}`, ap: a };
}
const timeSortKey = (e) => e.time || "99:99";
function localDateTime(e) {
  return `${isoDate(e)}T${pad2(e.getHours())}:${pad2(e.getMinutes())}`;
}
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0],
  newId = () => Math.random().toString(36).slice(2, 10),
  toNum = (e) => {
    const t = parseFloat(e);
    return isFinite(t) ? t : 0;
  };
function roundTo(e, t) {
  const n = Math.pow(10, t);
  return Math.round(e * n) / n;
}
function fmt(e, t = 2) {
  return isFinite(e) ? roundTo(e, t).toLocaleString(void 0, { maximumFractionDigits: t }) : "—";
}
function fmtMass(e) {
  return 0 === e
    ? "0 mg"
    : Math.abs(e) < 0.001
      ? fmt(1e6 * e, 0) + " ng"
      : Math.abs(e) < 1
        ? fmt(1e3 * e, 1e3 * e < 10 ? 1 : 0) + " mcg"
        : fmt(e, e < 10 ? 2 : 1) + " mg";
}
function fmtDuration(e) {
  if (null === e || !isFinite(e)) return "—";
  if (e < 60) return `${Math.floor(e)} days`;
  const t = e / 30.44;
  return t < 24 ? `~${Math.round(t)} months` : `~${(t / 12).toFixed(1)} years`;
}
const toMg = (e, t) => ("mcg" === t ? toNum(e) / 1e3 : toNum(e)),
  isIU = (e) => !(!e || "iu" !== e.base),
  massUnit = (e) => (isIU(e) ? "IU" : "mg"),
  concUnit = (e) => (isIU(e) ? "IU/mL" : "mg/mL");
function fmtAmount(e, t) {
  return isIU(t) ? (e ? fmt(e, Math.abs(e) < 10 ? 2 : 1) + " IU" : "0 IU") : fmtMass(e);
}
const fromMg = (e, t) => ("mcg" === t ? 1e3 * e : e),
  compoundById = (e) => appData.compounds.find((t) => t.id === e),
  protocolById = (e) => appData.protocols.find((t) => t.id === e),
  batchById = (e) => appData.batches.find((t) => t.id === e),
  liveBatches = (e) => appData.batches.filter((t) => t.compoundId === e && "finished" !== t.status),
  currentBatch = (e) => liveBatches(e).find((e) => toNum(e.openMg) > 0) || liveBatches(e).find((e) => e.sealed > 0);
// b97: protocol batch pin. A protocol can name the batch it draws from (p.batchId).
// No pin: the old rule (currentBatch). Pinned and still stocked: that batch.
// Pinned but finished: another live batch of the same compound AND the same strength,
// open one first. Never a different strength: then null, and pinFinished(p) is true.
const batchHasStock = (b) => !!(b && "finished" !== b.status && (toNum(b.openMg) > 0 || toNum(b.sealed) > 0));
function protocolBatch(p) {
  if (!p) return null;
  if (!p.batchId) return currentBatch(p.compoundId);
  const b = batchById(p.batchId);
  if (b && b.compoundId === p.compoundId && batchHasStock(b)) return b;
  if (!b) return null;
  const same = liveBatches(p.compoundId).filter(
    (x) =>
      x.id !== b.id &&
      batchHasStock(x) &&
      Math.abs(toNum(x.vialMg) - toNum(b.vialMg)) < 1e-9 &&
      (x.vialUnit || "") === (b.vialUnit || ""),
  );
  return same.find((x) => toNum(x.openMg) > 0) || same[0] || null;
}
const pinFinished = (p) => !!(p && p.batchId && !p.pen && !protocolBatch(p));
const PIN_DONE = "Pinned batch is finished, pick a vial.";
function batchChoiceText(b, noName) {
  const c = compoundById(b.compoundId);
  return `${noName ? "" : (c ? c.name : "?") + " · "}${batchText(b)} · ${fmtAmount(toNum(b.openMg), c)} open · ${toNum(b.sealed)} sealed${b.lot ? " · lot " + b.lot : ""}${b.vendor ? " · " + b.vendor : ""}${"finished" === b.status || !batchHasStock(b) ? " · finished" : ""}`;
}
function findCompound(e) {
  const t = canonicalKey(e);
  return t ? appData.compounds.find((e) => canonicalKey(e.name) === t) : void 0;
}