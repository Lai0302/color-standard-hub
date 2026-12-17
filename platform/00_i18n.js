/* ===== 00 i18n: bilingual (ZH / EN) switch + data translations ===== */
const LANG_KEY = "hbp-lang";
function getLang() {
  try { return localStorage.getItem(LANG_KEY) === "en" ? "en" : "zh"; }
  catch (e) { return "zh"; }
}
const isEn = () => getLang() === "en";
const L = (zh, en) => (isEn() ? (en != null ? en : zh) : zh);

const SCREEN_NOTE = {
  zh: "官方 sRGB 校准：屏幕颜色与 HEX/RGB 仅供参考，打样与验收以公司实体色卡或封存实物色样为准。",
  en: "Calibrated official sRGB: Screen colours & HEX/RGB are for reference only — always verify against physical cards or archived swatches."
};

const STD_EN = {
  note: "ColorStd Colour Standards V1.0 inspection rules, effective 2027-01-01. Solid powder-coating base ΔE00 1.0 aligns with T/CNFPIA 3047-2025.",
  types: {
    metal: {
      basis: "RAL CLASSIC K7 (2019 edition, 213 colours)",
      method: "D65 / 10° spectrophotometer ΔE00; visual check in light booth under D65 + secondary illuminant against master sample",
      materials: { steel: "Iron / Steel", aluminium: "Aluminium", stainless: "Stainless Steel" },
      processes: { powder: "Powder Coating", stove: "Stoving Varnish", spray: "Spray Paint", metallicPaint: "Metallic Paint", plating: "Electroplating", anodize: "Anodising" },
      finishes: { smooth: "Smooth", fineTexture: "Fine Sand Texture", texture: "Coarse Texture", leather: "Leather Grain", frosted: "Frosted / Matte", brushed: "Brushed" },
      extras: { film: "Coating Thickness (μm)", adhesion: "Adhesion (Cross-hatch)" }
    },
    plastic: {
      basis: "PANTONE Formula Guide Coated / Uncoated (use U for gloss ≤ 15 GU or frosted)",
      method: "D65 / 10° spectrophotometer ΔE00; compare against master sample with matching texture and gloss",
      materials: { pp: "PP", pe: "PE", peRattan: "PE Rattan", abs: "ABS", pvc: "PVC", pa: "Nylon PA" },
      processes: { injection: "Injection Moulding", extrude: "Extrusion", blow: "Blow Moulding", spray: "Spray Coating", plating: "Plating" },
      finishes: { smooth: "Glossy / Smooth", fineTexture: "Fine Mould Texture", texture: "Coarse Mould Texture", leather: "Leather Grain", frosted: "Frosted / Matte" },
      extras: { grain: "Texture Code (Mold-Tech / VDI 3400)", batch: "Batch-to-Batch ΔE Requirement" }
    },
    textile: {
      basis: "PANTONE FHI Cotton TCX (look up via matching FHIP110A TPG paper swatch)",
      method: "Original fabric swatch ≥ 10×10 cm; D65 / 10° ΔE; grey scale ISO 105-A02; never use TPG paper swatch alone for final sign-off",
      materials: { cotton: "Cotton", polyester: "Polyester", textilene: "Textilene", canvas: "Canvas", acrylic: "Acrylic", velvet: "Velvet" },
      processes: { solutionDyed: "Solution-Dyed", yarnDyed: "Yarn-Dyed", pieceDyed: "Piece-Dyed", pvcCoated: "PVC Coated", printed: "Printed" },
      finishes: { plainWeave: "Plain Weave", twillWeave: "Twill Weave", linenWeave: "Linen Weave", jacquard: "Jacquard", pile: "Pile / Velvet", mesh: "Mesh" },
      extras: { fastLight: "Light Fastness (ISO 105-B02)", fastRub: "Rubbing Fastness Dry/Wet (ISO 105-X12)", fastWash: "Washing Fastness (ISO 105-C06)" }
    }
  }
};

function stdFieldL(type, field, fallback) {
  if (!isEn()) return fallback;
  if (!type) return STD_EN[field] || fallback;
  return (STD_EN.types[type] && STD_EN.types[type][field]) || fallback;
}
function optLabelL(type, group, key, fallback) {
  if (!isEn()) return fallback;
  const g = STD_EN.types[type] && STD_EN.types[type][group];
  return (g && g[key]) || fallback;
}

const TRACK_T_EN = {
  hard: "Metal · RAL K7",
  coated: "Plastic Gloss · PANTONE C",
  uncoated: "Plastic Matte · PANTONE U",
  textile: "Textile · PANTONE TCX"
};
const TRACK_S_EN = { hard: "Metal", coated: "Plastic C", uncoated: "Plastic U", textile: "Textile" };
const STAGE_EN = {
  pending: ["Pending Card", "Has colour name & Web HEX; standard card awaiting purchasing survey"],
  candidate: ["Pending QA", "Card attached; awaiting QA verification against physical card"],
  approved: ["Approved", "Card confirmed by QA; ready for use"],
  sealed: ["Sealed", "Application record has physical seal sample no."],
  issued: ["Issued", "Added to supplier colour library"],
  retired: ["Retired", "No longer in use"]
};
const ROLE_EN = { qa: "QA", purchasing: "Purchasing", buyer: "Buyer", other: "Other" };
const ITEM_ST_EN = { draft: "Draft", review: "Pending Review", confirmed: "Confirmed" };
const MASTER_ST_EN = { approved: "Approved", candidate: "Pending QA", retired: "Retired" };
const HUE_EN = {
  red: "Red", orange: "Orange", yellow: "Yellow", green: "Green",
  cyan: "Cyan", blue: "Blue", purple: "Purple", pink: "Pink",
  brown: "Brown / Beige", white: "White", grey: "Grey", black: "Black"
};
const SAMPLE_STATUS_MAP = {
  need_sample: { zh: "待寄色样", en: "Sample Requested", cls: "warn" },
  in_transit: { zh: "已寄出待收", en: "Sample Sent", cls: "brand" },
  received: { zh: "采购办已收样（待对卡）", en: "Received (Match Card)", cls: "cand" },
  approved: { zh: "已确认闭环", en: "Confirmed", cls: "ok" },
  redo: { zh: "退回重寄", en: "Redo Requested", cls: "warn" }
};
const SAMPLE_RES_MAP = {
  merged_existing: { zh: "线下对卡 → 并入现有标准色", en: "Matched Card → Merged Existing", cls: "ok" },
  created_new: { zh: "线下对卡 → 新建标准色入库", en: "Matched Card → Created New", cls: "brand" },
  factory_sample_std: { zh: "无对应卡号 → CS 厂标色样", en: "No Card → CS Factory Sample", cls: "cand" }
};
const sampleResL = k => { const x = SAMPLE_RES_MAP[k]; return x ? (isEn() ? x.en : x.zh) : ""; };
const sampleStL = k => { const x = SAMPLE_STATUS_MAP[k] || SAMPLE_STATUS_MAP.need_sample; return isEn() ? x.en : x.zh; };
const SUP_STATUS_MAP = {
  replied_codes: { zh: "已报色号", en: "Replied Codes", cls: "ok" },
  replied_no_card: { zh: "需寄色样/拆分", en: "Sample / Breakdown", cls: "warn" },
  awaiting_reply: { zh: "待回传 (12/14)", en: "Awaiting Reply", cls: "gray" },
  pilot: { zh: "试点色库", en: "Pilot Library", cls: "brand" },
  demo: { zh: "演示示例", en: "Demo", cls: "brand" }
};
const supStL = k => { const x = SUP_STATUS_MAP[k]; return x ? (isEn() ? x.en : x.zh) : (k || ""); };

const NM_EN = {
  metaStatus: "Finalised",
  metaSource: "Salsify 2026-11-16 audit (Phase 1 solid 161,930 SKUs); 11-23 anchor factories; 12-09 purchasing survey",
  pillars: {
    naming: {
      title: "Colour Naming Rules",
      bullets: ["EN formula: [Shade] + Base Colour + [Effect]", "Unified capitalisation, British spelling & forbidden patterns"]
    },
    dict: {
      title: "Bilingual & Synonym Mapping",
      bullets: ["Maps historical spellings to each standard name", "e.g. antra, anthracite, smoke grey → Anthracite"]
    },
    cards: {
      title: "Standard Card Numbers",
      bullets: ["4 card systems by material: RAL (Metal), PANTONE C/U (Plastic), TCX (Textile)", "Set from factory survey; tolerances by material & process"]
    },
    usage: {
      title: "Usage & Sample Governance",
      bullets: ["Colour field restricted to standard values", "No-card suppliers confirm physical colour sample via Purchasing Office"]
    }
  },
  rules: {
    oneLine: [
      "Every colour has one Standard Name: [Shade] + Base Colour + [Effect], and maps to one card code per material.",
      "Commercial selling names (e.g. Graphite, Marine) are kept separately under a Standard Name; Factories, QA and MDM use Standard Names only."
    ],
    patterns: [
      ["① Base Colour", "One of the 12 base colour terms", "Black, Grey, Beige"],
      ["② Shade + Base", "Only Light or Dark in front; no Mid/Medium modifier", "Light Grey, Dark Brown"],
      ["③ Dual Hue", "Modifier first + main hue second (filed under main hue)", "Grey Green (greenish-grey → Green), Blue Grey"],
      ["④ Whitelisted Name", "Approved specific colour names in Appendix A", "Anthracite, Navy Blue, Cloud Grey"]
    ],
    format: [
      ["Capitalisation", "Title Case (first letter of each word uppercase)", "Light Grey", "light grey / LIGHT GREY"],
      ["Spelling", "British English consistently", "Grey, Galvanised, Colour", "Gray, Galvanized"],
      ["Spacing & Punct.", "Single space; no hyphens, slashes, underscores, brackets", "Grey Green", "Grey-Green, Grey/Green, CharcoalGrey"],
      ["Length", "Maximum 3 words", "Dark Grey Metallic", "Very Dark Charcoal Grey"],
      ["Numbers / Codes", "No card codes or digits inside colour name", "Anthracite", "Anthracite 7016, RAL7016"],
      ["Suffixes", "No Colour / Color / Tone / Shade suffix", "Beige", "Beige Colour, Beige Tone"],
      ["Abbreviations", "No abbreviations or short forms", "Light Grey, Anthracite", "Lt Grey, Antra"]
    ],
    chinese: [
      "Format: [Effect] + [浅/深] + Hue + '色', always ending with '色' (e.g. 浅灰色, 灰绿色).",
      "Whitelisted names use fixed Chinese names ending in '色' (e.g. 酒红色, 藏青色, 芥末黄色).",
      "One name per colour — no slashes, brackets or notes inside name ('烟灰 / 无烟煤灰' ✗)."
    ],
    sell: [
      "Must be linked to a Standard Name and registered in the Master Colour Library.",
      "Must not contradict physical hue (a grey colour cannot carry 'Sand Beige').",
      "Follows the same formatting rules; no gloss words allowed.",
      "For product titles/PDPs/marketing only; Factories, QA, POs and MDM use Standard Names.",
      "New selling names are proposed by Content, approved by Buyer, registered by QE."
    ],
    special: [
      ["Gloss & Texture", "High Gloss, Matt, Satin, Sand, Brushed go into 'Finish / Surface Effect', not colour name."],
      ["Metallic", "Silver and Gold are whitelisted names; plating/anodising/lacquer goes in Application Records."],
      ["Lighting", "Warm White / Cold White describe body colour; LED light colour temperature goes in CCT attribute."],
      ["Multi-colour", "No combined names ('Red and Black' ✗). Record primary and secondary standard colours separately."],
      ["Wood / Stone / Pattern", "Out of V1.0 scope (planned V1.1); never mislabel wood look as Brown or Corten as Black."],
      ["Same Colour, Diff Material", "Keep the same Standard Name; material/process/ΔE differences go in Application Records."]
    ],
    forbid: [
      ["Gloss in Name", "High Gloss White, Matt Black", "White / Black + Finish field"],
      ["Misspelling", "Antracite, Lila", "Anthracite"],
      ["US Spelling", "Gray, Light Gray, Galvanized", "Grey, Light Grey, Galvanised"],
      ["Joined / Punct.", "CharcoalGrey, Grey/Green, Off-White", "Follow formatting rules"],
      ["Duplicates", "Marine & Navy Blue coexisting", "Unify to Standard Name; keep others as selling name"],
      ["Suffix / Code", "Mosaic Colour, Anthracite 7016", "Remove suffix; put card code in card field"],
      ["Combined Name", "Red and Black", "Enter primary & secondary separately"]
    ],
    newColour: [
      "Check Master Library first: reuse existing Standard or Selling Name if covered.",
      "Use ① Base Colour if one base term fits.",
      "Use ② Light / Dark + Base Colour to distinguish shades.",
      "Use ③ Dual Hue (modifier + main hue) for in-between hues.",
      "Otherwise propose ④ Whitelisted Name (requires Buyer + Content + QA sign-off).",
      "Verify: only create if sold side-by-side on the same SKU with a different card code.",
      "Assign Chinese name, family, fixed Web HEX (for Content), and physical card codes."
    ],
    governance: [
      ["Add / Edit / Retire Standard Name", "Any department", "Buyer + Content + QA"],
      ["Whitelist Changes", "QE Team", "Buyer + Content + QA"],
      ["New Selling Name", "Content Team", "Buyer"],
      ["Rule Revision", "QE Team", "Buyer + Content + QA + Management"]
    ]
  },
  usage: [
    { title: "Colour field restricted to Standard Values", status: "MDM Action", body: "Salsify / MDM colour fields, POs, supplier libraries and QA logs must use Standard Names only." },
    { title: "Selling names must be registered", status: "Registered", body: "PDPs may display selling names, provided they are mapped to a Standard Name in the Master Library." },
    { title: "New colour onboarding flow", status: "Supported", body: "Propose → Name & Check → Assign 4 Card Codes (RAL / C / U / TCX) → QA Card Check → Seal Sample → Supplier Library." },
    { title: "No-card supplier colour sample confirmation", status: "Purchasing Flow", body: "If a supplier has no standard card library, factory sends physical colour sample → Purchasing Office receives & logs → Purchasing Office confirms (Pass / Redo) and issues CS-YYYY-SUP-DEMO as that factory's standard." },
    { title: "Single source of truth & annual review", status: "Policy", body: "This platform is the single source of truth for names, Web HEX, cards and sample logs; reviewed annually. Retired names/HB codes are never reused." }
  ],
  patMap: {
    "① 基础色": "① Base Colour",
    "② 深浅 + 基础色": "② Shade + Base",
    "③ 双色相（修饰色 + 主色）": "③ Dual Hue",
    "④ 认可专有色名": "④ Whitelisted Name"
  },
  kindMap: {
    "标准写法": "Standard Name",
    "同义写法（统一为标准名）": "Synonym (Unified)",
    "卖点名（保留展示，挂到标准名）": "Selling Name (Mapped)",
    "光泽词拆出": "Gloss Term Split",
    "拼写错误": "Misspelling",
    "拼写（美式 → 英式）": "US → UK Spelling",
    "格式错误（连写）": "Format Error (Joined)"
  }
};

function nmPatL(p) { return isEn() ? (NM_EN.patMap[p] || p) : p; }
function nmKindL(k) { return isEn() ? (NM_EN.kindMap[k] || k) : k; }
