/* ===== 01 core: constants, utils, colour maths, reference index, state, UI helpers ===== */
const APP = { zh: "企业内部颜色标准查询工作台", en: "ColorStd Colour Standards", ver: "2.3", date: "2026-12-14", credit: "Made by QE Team · Author: Lay.Wang & Jack.Yang" };
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtN = n => Number(n || 0).toLocaleString("en-US");
const today = () => new Date().toISOString().slice(0, 10);
const nowISO = () => new Date().toISOString();
const uidOf = p => (p || "x") + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clone = o => JSON.parse(JSON.stringify(o));
const ICON_SEARCH = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

/* ---------- colour maths (sRGB → CIELAB D65, CIEDE2000) ---------- */
function hexToRgb(hex) { const h = String(hex || "#000").replace("#", ""); const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbToLab([r, g, b]) {
  const f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const R = f(r), G = f(g), B = f(b);
  let X = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047;
  let Y = (R * 0.2126729 + G * 0.7151522 + B * 0.0721750) / 1.0;
  let Z = (R * 0.0193339 + G * 0.1191920 + B * 0.9503041) / 1.08883;
  const k = t => t > 0.008856 ? Math.cbrt(t) : (7.787 * t + 16 / 116);
  X = k(X); Y = k(Y); Z = k(Z);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
function de00(l1, l2) {
  const [L1, a1, b1] = l1, [L2, a2, b2] = l2, rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Math.pow(Cb, 7) / (Math.pow(Cb, 7) + Math.pow(25, 7))));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const hp = (a, b) => { if (a === 0 && b === 0) return 0; const h = Math.atan2(b, a) / rad; return h >= 0 ? h : h + 360; };
  const h1p = hp(a1p, b1), h2p = hp(a2p, b2);
  const dLp = L2 - L1, dCp = C2p - C1p;
  let dhp = 0; if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(dhp * rad / 2);
  const Lbp = (L1 + L2) / 2, Cbp = (C1p + C2p) / 2;
  let hbp = h1p + h2p; if (C1p * C2p !== 0) { hbp = Math.abs(h1p - h2p) > 180 ? (h1p + h2p + 360) / 2 : (h1p + h2p) / 2; if (hbp >= 360) hbp -= 360; }
  const T = 1 - 0.17 * Math.cos((hbp - 30) * rad) + 0.24 * Math.cos(2 * hbp * rad) + 0.32 * Math.cos((3 * hbp + 6) * rad) - 0.20 * Math.cos((4 * hbp - 63) * rad);
  const dTh = 30 * Math.exp(-Math.pow((hbp - 275) / 25, 2));
  const Rc = 2 * Math.sqrt(Math.pow(Cbp, 7) / (Math.pow(Cbp, 7) + Math.pow(25, 7)));
  const Sl = 1 + (0.015 * Math.pow(Lbp - 50, 2)) / Math.sqrt(20 + Math.pow(Lbp - 50, 2));
  const Sc = 1 + 0.045 * Cbp, Sh = 1 + 0.015 * Cbp * T, Rt = -Math.sin(2 * dTh * rad) * Rc;
  return Math.sqrt(Math.pow(dLp / Sl, 2) + Math.pow(dCp / Sc, 2) + Math.pow(dHp / Sh, 2) + Rt * (dCp / Sc) * (dHp / Sh));
}
const lchOf = lab => { const C = Math.hypot(lab[1], lab[2]); let h = Math.atan2(lab[2], lab[1]) * 180 / Math.PI; if (h < 0) h += 360; return [lab[0], C, h]; };
const textOn = hex => rgbToLab(hexToRgb(hex))[0] > 62 ? "#201A23" : "#FFFFFF";
const rgbStr = hex => `RGB(${hexToRgb(hex).join(", ")})`;
const officialSrcL = sys => ({
  RAL: "RAL Digital sRGB",
  PMC: "Pantone Connect sRGB",
  PMU: "Pantone Connect sRGB",
  FHI: "Pantone FHI sRGB",
  TCX: "Pantone FHI sRGB"
}[sys] || "Official sRGB");

/* hue families used for browsing the reference cards */
const HUES = [
  ["red", "红", "#C8262E"], ["orange", "橙", "#E8701F"], ["yellow", "黄", "#F0C419"], ["green", "绿", "#3E8E4A"],
  ["cyan", "青", "#2A9C9E"], ["blue", "蓝", "#2F5FA8"], ["purple", "紫", "#6E3B8F"], ["pink", "粉", "#E58BAE"],
  ["brown", "棕 / 米", "#8A5A3B"], ["white", "白", "#F4F2EC"], ["grey", "灰", "#8F9396"], ["black", "黑", "#1E1E1E"]
];
function hueFam(lab) {
  const [L, C, h] = lchOf(lab);
  if (C < 7) return L > 88 ? "white" : L < 22 ? "black" : "grey";
  if (C < 14 && L > 80) return "white";
  if (h >= 20 && h < 95 && L < 62 && C < 55) return "brown";
  if (h >= 50 && h < 100 && L >= 62 && C < 30) return "brown";
  if (h < 18 || h >= 350) return (L > 70 && C < 45) ? "pink" : "red";
  if (h < 50) return (L > 75 && C < 40) ? "pink" : "orange";
  if (h < 100) return "yellow";
  if (h < 175) return "green";
  if (h < 225) return "cyan";
  if (h < 285) return "blue";
  if (h < 320) return "purple";
  return (L > 55 ? "pink" : "purple");
}

/* ---------- reference library (company physical cards, digital edition) ---------- */
const PHY = window.CL_PHYSICAL_CATALOG || { meta: {}, ral2019: [], fhi2625: [] };
const CORE = window.CL_COMPANY || { ab: [] };
const ANCHOR = window.CL_ANCHOR || {};
const PMS = window.CL_PANTONE_CU || { coated: [], uncoated: [] };
const SYS = {
  RAL: { key: "RAL", label: "RAL CLASSIC K7", short: "RAL K7 2019", note: "2019 版 · 亮光 · 213 色", track: "hard", count: 0 },
  PMC: { key: "PMC", label: "PANTONE C", short: "PANTONE C 光面", note: "Formula Guide Coated · 塑料光面", track: "coated", count: 0 },
  PMU: { key: "PMU", label: "PANTONE U", short: "PANTONE U 哑面", note: "Formula Guide Uncoated · 塑料哑面", track: "uncoated", count: 0 },
  FHI: { key: "FHI", label: "PANTONE FHI", short: "PANTONE FHI", note: "FHIP110A · TPG 纸卡 2,625 色（同号对应棉布 TCX）", track: "textile", count: 0 }
};
const REF = { RAL: [], PMC: [], PMU: [], FHI: [], map: new Map() };
PHY.ral2019.forEach(r => { const lab = rgbToLab(hexToRgb(r[1])); const o = { sys: "RAL", code: r[0], key: "RAL:" + r[0], hex: r[1], en: r[2] || "", zh: r[3] || "", lab, lch: lchOf(lab), fam: hueFam(lab) }; REF.RAL.push(o); REF.map.set(o.key, o); });
PHY.fhi2625.forEach(r => { const lab = rgbToLab(hexToRgb(r[1])); const o = { sys: "FHI", code: r[0], key: "FHI:" + r[0], hex: r[1], en: r[2] || "", zh: "", lab, lch: lchOf(lab), fam: hueFam(lab) }; REF.FHI.push(o); REF.map.set(o.key, o); });
[["PMC", PMS.coated], ["PMU", PMS.uncoated]].forEach(([sys, rows]) => rows.forEach(r => { const lab = rgbToLab(hexToRgb(r[1])); const o = { sys, code: r[0], key: sys + ":" + r[0], hex: r[1], en: "", zh: "", lab, lch: lchOf(lab), fam: hueFam(lab) }; REF[sys].push(o); REF.map.set(o.key, o); }));
Object.keys(SYS).forEach(k => { SYS[k].count = REF[k].length; });
const SYS_PREFIX = { RAL: "RAL:", PMC: "PMC:", PMU: "PMU:" };
const refKeyOf = (system, code) => (SYS_PREFIX[system] || "FHI:") + code;      // TCX / TPG / FHI → FHI book
const refGet = (system, code) => REF.map.get(refKeyOf(system, code));
const codeLabOf = (sys, c) => sys === "RAL" ? "RAL " + c : sys === "PMC" ? "PANTONE " + c + " C" : sys === "PMU" ? "PANTONE " + c + " U" : c + " TCX";
const refLabel = r => r ? (r.sys === "FHI" ? r.code + " TPG/TCX" : codeLabOf(r.sys, r.code)) : "";
const refName = r => r ? [r.zh, r.en].filter(Boolean).join(" · ") : "";
function trackLabel(refObj) { if (!refObj) return ""; return codeLabOf(SYS_PREFIX[refObj.system] ? refObj.system : "FHI", refObj.code); }
/* 四套色卡：金属 RAL K7 · 塑料光面 PANTONE C · 塑料哑面 PANTONE U · 布料 PANTONE TCX */
const TRACKS = ["hard", "coated", "uncoated", "textile"];
const TRACK_SYS = { hard: "RAL", coated: "PMC", uncoated: "PMU", textile: "FHI" };
const TRACK_STORE = { hard: "RAL", coated: "PMC", uncoated: "PMU", textile: "TCX" };   // refs[track].system
const TRACK_T = { hard: "金属 · RAL K7", coated: "塑料光面 · PANTONE C", uncoated: "塑料哑面 · PANTONE U", textile: "布料 · PANTONE TCX" };
const TRACK_S = { hard: "金属", coated: "塑料 C", uncoated: "塑料 U", textile: "布料" };
const trackTL = tr => isEn() ? (TRACK_T_EN[tr] || TRACK_T[tr]) : (TRACK_T[tr] || tr);
const trackSL = tr => isEn() ? (TRACK_S_EN[tr] || TRACK_S[tr]) : (TRACK_S[tr] || tr);
const SYS_TRACK = { RAL: "hard", PMC: "coated", PMU: "uncoated", FHI: "textile" };
function trackFor(type, it) {   // 产品类型（+ 光泽 / 表面）→ 用哪一套色卡
  if (type === "textile") return "textile";
  if (type === "plastic") { const gu = it && it.glossGU != null ? +it.glossGU : (it && it.gloss ? +String(it.gloss).replace(/\D/g, "") : NaN); return it && (it.finish === "frosted" || gu <= 15) ? "uncoated" : "coated"; }
  return "hard";
}
const typeHasCard = (m, type) => !!(m && m.refs && (type === "plastic" ? (m.refs.coated || m.refs.uncoated) : m.refs[trackFor(type)]));
function nearest(list, lab, n, skipKey) { return list.filter(x => x.key !== skipKey).map(x => ({ x, d: de00(lab, x.lab) })).sort((a, b) => a.d - b.d).slice(0, n); }

/* ---------- product types (labels) ---------- */
const TYPES = ["metal", "plastic", "textile"];
const SUP_TYPES = ["metal", "plastic", "textile", "tbd"];
const TYPE_ZH = { metal: "金属", plastic: "塑料", textile: "布料", tbd: "待定材质" };
const TYPE_EN = { metal: "Metal", plastic: "Plastic", textile: "Textile", tbd: "Material TBD" };
const TYPE_IC = { metal: "金", plastic: "塑", textile: "布", tbd: "?" };
const typeL = t => isEn() ? (TYPE_EN[t] || t) : (TYPE_ZH[t] || t);
const typeIcL = t => isEn() ? ({ metal: "M", plastic: "P", textile: "T", tbd: "?" }[t] || t) : (TYPE_IC[t] || t);
const LIGHTS = ["D65", "TL84", "A", "CWF", "U30"];
const ITEM_STATUS = { draft: ["草稿", "gray"], review: ["待确认", "cand"], confirmed: ["已确认", "ok"] };
const itemStL = k => isEn() ? (ITEM_ST_EN[k] || k) : ((ITEM_STATUS[k] || [k])[0]);
const MASTER_STATUS = { approved: ["已入库", "ok"], candidate: ["待确认", "cand"], retired: ["已停用", "gray"] };
const masterStL = k => isEn() ? (MASTER_ST_EN[k] || k) : ((MASTER_STATUS[k] || [k])[0]);
const FAMILIES = (CORE.families || []).map(f => ({ id: f.id === "Metallic Golds" ? "Metallic Gold" : f.id, zh: f.zh, en: f.en, hex: f.hex }));
if (!FAMILIES.find(f => f.id === "Metallic Gold")) FAMILIES.push({ id: "Metallic Gold", zh: "金属金色系", en: "Metallic Gold", hex: "#D4AF37" });
const famZh = id => (FAMILIES.find(f => f.id === id) || {}).zh || id || "未分组";
const famL = id => { const f = FAMILIES.find(x => x.id === id); return f ? (isEn() ? f.en : f.zh) : (id || L("未分组", "Other")); };
const hueL = k => isEn() ? (HUE_EN[k] || k) : ((HUES.find(h => h[0] === k) || [])[1] || k);
const HUE2FAM = { red: "Red", orange: "Orange", yellow: "Yellow", green: "Green", cyan: "Blue", blue: "Blue", purple: "Purple", pink: "Pink", brown: "Brown", white: "White", grey: "Grey", black: "Black" };

/* ---------- state ---------- */
const RT = window.__CL_RUNTIME__ || null;
const state = {
  view: "ref", refSys: "RAL", refQ: "", refFam: "all", refSort: "code", refLimit: 240, compare: [],
  master: {}, suppliers: {}, versions: {}, samples: {}, standards: null,
  refMat: "", refOnlyMaster: false, refMatFold: false,
  mQ: "", mStage: "all", mTab: "browse", todoOpen: {}, mFam: "all", mType: "all", stdSec: "naming", nmQ: "", nmFam: "all", nmChk: "", nmType: "", supId: null, stEdit: false,
  collSub: "draft", collQ: "", smpQ: "", smpSt: "all", smpFty: "all", smpBuyer: "all", supFilter: "all", supQ: "",
  db: null, dl: null, ro: false, loaded: { master: false, suppliers: false, settings: false, samples: false }
};
const ROLE_ZH = { qa: "QA", purchasing: "采购", buyer: "买手", other: "其他" };
const roleL = r => isEn() ? (ROLE_EN[r] || r) : (ROLE_ZH[r] || r);
state.me = { role: "qa", name: "" };
try { const u = JSON.parse(localStorage.getItem("hbp-user") || "null"); if (u && ROLE_ZH[u.role]) state.me = { role: u.role, name: String(u.name || "") }; } catch (e) {}
const whoAmI = () => `${roleL(state.me.role) || ""}${state.me.name ? " · " + state.me.name : L(" · 未填姓名", " · Unnamed")}`;
try { const v = localStorage.getItem("hbp-view"); if (v) state.view = v; const mt = localStorage.getItem("hbp-mtab"); if (["todo", "std", "collection", "samples"].includes(mt)) state.mTab = mt; const ss = localStorage.getItem("hbp-stdsec"); if (ss) state.stdSec = ss; const rm = localStorage.getItem("hbp-refmat"); if (rm) state.refMat = rm; state.refMatFold = localStorage.getItem("hbp-refmatfold") === "1"; } catch (e) {}

/* ---------- master helpers ---------- */
const mList = () => Object.entries(state.master).map(([id, d]) => Object.assign({ id }, d)).sort((a, b) => String(a.hb).localeCompare(String(b.hb), "en", { numeric: true }));
const mWebHex = m => String((m && (m.webHex || m.hex)) || "#CCCCCC").toUpperCase();
function mHex(m) { for (const tr of TRACKS) { const x = m.refs && m.refs[tr] && refGet(TRACK_SYS[tr], m.refs[tr].code); if (x) return x.hex; } return mWebHex(m); }
function mTrackHex(m, tr) { const x = m.refs && m.refs[tr] && refGet(TRACK_SYS[tr], m.refs[tr].code); return x ? x.hex : null; }
function mTexHex(m) { const t = m.refs && m.refs.textile && refGet("FHI", m.refs.textile.code); return t ? t.hex : null; }
function mUsage(mid) { return Object.entries(state.suppliers).filter(([, s]) => (s.items || []).some(i => i.masterId === mid)).map(([id, s]) => ({ id, code: s.code, name: s.name })); }
function masterByRef(system, code) { const tr = SYS_TRACK[system] || "textile"; return mList().filter(m => { const x = (m.refs || {})[tr]; return x && (x.code === code || (!x.altNote && (x.alt || []).includes(code))); }); }
function nextNewHb() { let n = 1; const used = new Set(mList().map(m => m.hb)); while (used.has("CS-N" + String(n).padStart(3, "0"))) n++; return "CS-N" + String(n).padStart(3, "0"); }
function findMasterNearestByLab(lab, track, limit, cardCode) {
  const list = mList().filter(m => m.status !== "retired").map(m => {
    const trRef = track && m.refs ? m.refs[track] : null;
    const exact = !!(cardCode && trRef && (trRef.code === cardCode || (trRef.alt || []).includes(cardCode)));
    const compareHex = (track && mTrackHex(m, track)) || mHex(m);
    const dE = exact && trRef.code === cardCode ? 0 : de00(lab, rgbToLab(hexToRgb(compareHex)));
    return {
      m, dE, exact,
      trackHasCard: !!trRef,
      trackCardLabel: trRef ? trackLabel(trRef) : "",
      trackConfirmed: !!(trRef && trRef.status === "confirmed"),
      compareHex
    };
  });
  list.sort((a, b) => (b.exact - a.exact) || (a.dE - b.dE));
  return list.slice(0, limit || 5);
}

/* ---------- UI helpers ---------- */
let toastT = null;
function toast(msg, ms) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), ms || 2600); }
function openDrawer(html, onMount) { const d = $("#drawer"); d.innerHTML = html; d.classList.add("on"); $("#ov").classList.add("on"); d.querySelectorAll("[data-close]").forEach(b => b.onclick = closeDrawer); if (onMount) onMount(d); }
function closeDrawer() { $("#drawer").classList.remove("on"); $("#ov").classList.remove("on"); }
function openModal(html, onMount, wide) { const m = $("#modal"); m.className = "modal on" + (wide ? " wide" : ""); m.innerHTML = html; $("#mov").classList.add("on"); m.querySelectorAll("[data-mclose]").forEach(b => b.onclick = closeModal); if (onMount) onMount(m); }
function closeModal() { const m = $("#modal"); m.className = "modal"; m.innerHTML = ""; $("#mov").classList.remove("on"); }
function confirmBox(msg, okText) {
  return new Promise(res => {
    openModal(`<div class="dh"><h3>${L("请确认", "Please Confirm")}</h3><button class="x" data-mclose>×</button></div><div class="db"><p style="margin:0">${msg}</p></div><div class="df"><button class="btn" data-mclose>${L("取消", "Cancel")}</button><button class="btn pri" id="cfOk">${esc(okText || L("确定", "Confirm"))}</button></div>`, m => {
      $("#cfOk", m).onclick = () => { closeModal(); res(true); };
      m.querySelectorAll("[data-mclose]").forEach(b => b.onclick = () => { closeModal(); res(false); });
    });
  });
}
function promptBox(title, fields, okText) {
  return new Promise(res => {
    const body = fields.map((f, i) => `<div class="${f.full ? "full" : ""}"><label>${esc(f.label)}</label>${f.type === "textarea" ? `<textarea class="f" rows="3" data-i="${i}" placeholder="${esc(f.ph || "")}">${esc(f.value || "")}</textarea>` : `<input class="f" data-i="${i}" value="${esc(f.value || "")}" placeholder="${esc(f.ph || "")}">`}</div>`).join("");
    openModal(`<div class="dh"><h3>${esc(title)}</h3><button class="x" data-mclose>×</button></div><div class="db"><div class="form">${body}</div></div><div class="df"><button class="btn" data-mclose>${L("取消", "Cancel")}</button><button class="btn pri" id="pbOk">${esc(okText || L("保存", "Save"))}</button></div>`, m => {
      $("#pbOk", m).onclick = () => { const vals = fields.map((f, i) => $(`[data-i="${i}"]`, m).value.trim()); closeModal(); res(vals); };
      m.querySelectorAll("[data-mclose]").forEach(b => b.onclick = () => { closeModal(); res(null); });
      const first = $("[data-i]", m); if (first) first.focus();
    });
  });
}
$("#ov").onclick = closeDrawer;
$("#mov").onclick = closeModal;
document.addEventListener("keydown", e => { if (e.key === "Escape") { if ($("#modal").classList.contains("on")) closeModal(); else closeDrawer(); } });

/* ---------- writes ---------- */
/* ---------- 现状版 / 完整版（演示）切换 ---------- */
const FULL = window.__HB_FULL__ || null;
state.demo = false; try { state.demo = !!FULL && localStorage.getItem("hbp-mode") === "full"; } catch (e) {}
state.liveMaster = {};
function demoMaster(o) {   // 完整版：每色四套拟定卡号；本机数据与 Web HEX 不变
  const r = {}; Object.entries(o).forEach(([id, m]) => { const f = FULL && FULL.refs[id]; r[id] = f ? Object.assign({}, m, { refs: JSON.parse(JSON.stringify(f)), status: m.status === "retired" ? "retired" : "approved" }) : m; }); return r;
}
function applyMode() {
  state.master = state.demo ? demoMaster(state.liveMaster) : state.liveMaster;
  const nm = window.__HB_NAMING__;
  if (nm && FULL) nm.colours.forEach(c => { if (!("_liveCards" in c)) c._liveCards = c.cards || null; const k = state.demo ? FULL.cards[c.code] : c._liveCards; if (k) c.cards = k; else delete c.cards; });
  state.ro = state.roBase || state.demo;
  document.body.classList.toggle("demo", state.demo);
}
async function dbSet(col, id, data) {
  if (state.demo) { toast(L("完整版是演示数据，不能修改。请切换到「现状版」再改", "Full Demo is read-only. Switch to Live Data to edit.")); throw new Error("demo"); }
  if (state.ro) { toast(L("只读模式不能修改", "Read-only mode cannot save changes")); throw new Error("ro"); }
  try { await state.db.collection(col).doc(id).set(data); }
  catch (e) { toast(e && e.code === "permission_denied" ? L("没有修改权限", "Permission denied") : L("保存失败，请重试", "Save failed, please retry")); throw e; }
}
async function dbDel(col, id) {
  if (state.ro) { toast(L("只读模式不能修改", "Read-only mode cannot delete")); throw new Error("ro"); }
  try { await state.db.collection(col).doc(id).delete(); } catch (e) { toast(L("删除失败", "Delete failed")); throw e; }
}
/* 保存文件：先让用户确认 / 修改文件名（默认带日期和时间，不会覆盖之前导出的文件），再“另存为”或下载 */
function fileStamp() { const d = new Date(), p = n => String(n).padStart(2, "0"); return `${today()}_${p(d.getHours())}${p(d.getMinutes())}`; }
const cleanFileName = s => String(s || "").replace(/[\\/:*?"<>|]+/g, "_").replace(/\s+/g, " ").trim();
async function writeFile(name, blob, viaPicker) {
  const host = state.dl && !state.dl.__local;   // 平台托管页面用宿主的下载；本地版 / 内网版走浏览器
  if (host) { await state.dl.save({ filename: name, data: blob }); return true; }
  if (viaPicker && window.showSaveFilePicker) {
    const ext = (name.match(/\.[a-z0-9]+$/i) || [""])[0];
    try {
      const h = await window.showSaveFilePicker({ suggestedName: name, startIn: "desktop", types: ext ? [{ description: ext.slice(1).toUpperCase() + (isEn() ? " File" : " 文件"), accept: { [blob.type || "application/octet-stream"]: [ext] } }] : undefined });
      const w = await h.createWritable(); await w.write(blob); await w.close(); return h.name || name;
    } catch (e) { if (e && e.name === "AbortError") return false; }   // 用户取消；其他错误改用普通下载
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return name;
}
function saveFile(name, blob) {
  const ext = (name.match(/\.[a-z0-9]+$/i) || [""])[0], base = name.slice(0, name.length - ext.length).replace(today(), fileStamp());
  const picker = !(state.dl && !state.dl.__local) && !!window.showSaveFilePicker;
  const dlOk = !picker || location.protocol !== "file:";   // 本地文件打开时，浏览器直接下载会丢掉文件名，所以只用“另存为”
  return new Promise(res => {
    openModal(`<div class="dh"><h3>${L("保存文件", "Save File")}</h3><button class="x" data-mclose>×</button></div>
      <div class="db"><label>${L("文件名（可以修改）", "File name (editable)")}</label><div class="row" style="flex-wrap:nowrap;gap:6px"><input class="f" id="sfName" value="${esc(base)}" autocomplete="off" style="flex:1;min-width:0"><span class="mono muted">${esc(ext)}</span></div>
      <p class="small muted" style="margin:8px 0 0">${L("默认文件名带日期和时间，每次导出都是新文件，不会覆盖之前的版本。", "Default filename includes date & time so previous exports are never overwritten.")}${picker ? L("点「另存为…」后可以选择桌面等位置，也可以再改一次文件名。", " Click 'Save As…' to choose destination folder.") : L("文件会保存到浏览器的下载文件夹。", " File will be saved to your browser Downloads folder.")}</p></div>
      <div class="df"><button class="btn" data-mclose>${L("取消", "Cancel")}</button><span class="sp"></span>${picker && dlOk ? `<button class="btn" id="sfDl" type="button">${L("直接下载", "Download")}</button>` : ""}${picker ? `<button class="btn pri" id="sfAs" type="button">${L("另存为…", "Save As…")}</button>` : `<button class="btn pri" id="sfDl" type="button">${L("保存", "Save")}</button>`}</div>`, m => {
      const inp = $("#sfName", m);
      const go = async via => {
        const nm = cleanFileName(inp.value) || cleanFileName(base); closeModal();
        try { const r = await writeFile(nm + ext, blob, via); if (r) toast(L("已保存：", "Saved: ") + (typeof r === "string" ? r : nm + ext)); else toast(L("已取消保存", "Save cancelled")); res(r); }
        catch (e) { toast(L("保存未完成", "Save failed")); res(false); }
      };
      if ($("#sfDl", m)) $("#sfDl", m).onclick = () => go(false);
      if ($("#sfAs", m)) $("#sfAs", m).onclick = () => go(true);
      inp.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); go(picker); } });
      m.querySelectorAll("[data-mclose]").forEach(b => b.onclick = () => { closeModal(); res(false); });
      setTimeout(() => { inp.focus(); inp.select(); }, 30);
    });
  });
}

/* search boxes: wait until Chinese / Japanese IME composition finishes before searching */
const searchBox = (id, ph, val, extraStyle) => `<label class="search ${val ? "has" : ""}"${extraStyle ? ` style="${extraStyle}"` : ""}>${ICON_SEARCH}<input id="${id}" placeholder="${esc(ph)}" value="${esc(val || "")}" autocomplete="off"><button type="button" class="clr" aria-label="${L("清空搜索", "Clear search")}" title="${L("清空", "Clear")}">×</button></label>`;
function bindSearch(el, apply, delay) {
  if (!el) return;
  let comp = false, t = null;
  const box = el.closest(".search"), clr = box && box.querySelector(".clr");
  const mark = () => { if (box) box.classList.toggle("has", !!el.value); };
  el.addEventListener("input", mark);
  if (clr) clr.onclick = e => { e.preventDefault(); el.value = ""; mark(); clearTimeout(t); apply(""); setTimeout(() => { const n = el.isConnected ? el : (el.id ? document.getElementById(el.id) : null); if (n) n.focus(); }, 0); };
  const run = () => { clearTimeout(t); t = setTimeout(() => apply(el.value), delay == null ? 200 : delay); };
  el.addEventListener("compositionstart", () => { comp = true; clearTimeout(t); });
  el.addEventListener("compositionend", () => { comp = false; run(); });
  el.addEventListener("input", e => { if (comp || e.isComposing) return; run(); });
  el.addEventListener("keydown", e => { if (e.key === "Enter" && !comp) { clearTimeout(t); apply(el.value); } });
}
function refocus(sel, pos) { const n = $(sel); if (!n) return; n.focus(); const p = pos == null ? n.value.length : pos; try { n.setSelectionRange(p, p); } catch (e) {} }
/* ---------- render scheduler & nav ---------- */
let rq = false;
function render() { if (rq) return; rq = true; requestAnimationFrame(() => { rq = false; draw(); }); }
/* ---------- navigation with "← 返回" (in-page back chip + browser back button) ---------- */
const viewL = v => ({ ref: L("参考库", "Reference"), master: L("内部标准色库", "Master Library"), sup: L("供应商色库", "Suppliers"), std: L("检验标准", "Inspection Std") }[v] || "");
const mtabL = t => ({ browse: L("标准色库", "Library"), collection: L("采购收集", "Survey"), samples: L("色样确认", "Samples"), todo: L("待办", "To-Do"), std: L("标准 V1.0", "Standard V1.0") }[t] || t);
const secL = s => ({ naming: L("① 命名规则", "① Naming"), dict: L("② 对照表", "② Mapping"), cards: L("③ 色号标准", "③ Cards"), usage: L("④ 使用规则", "④ Governance") }[s] || s);
state.navBack = [];
function navSnap() { return { view: state.view, mTab: state.mTab, stdSec: state.stdSec, nmType: state.nmType || "", supId: state.supId, y: window.scrollY || 0 }; }
function navLabel(s) {
  let l = viewL(s.view);
  if (s.view === "master") { l += " · " + mtabL(s.mTab || "browse"); if (s.mTab === "std") l += " · " + secL(s.stdSec); }
  if (s.view === "sup" && s.supId && state.suppliers[s.supId]) l += " · " + state.suppliers[s.supId].code;
  return l;
}
function navApply(s) {
  Object.assign(state, { view: s.view, mTab: s.mTab, stdSec: s.stdSec, nmType: s.nmType || "", supId: s.supId });
  try { localStorage.setItem("hbp-view", s.view); } catch (e) {}
  closeDrawer(); render(); setTimeout(() => window.scrollTo(0, s.y || 0), 40);
}
function go(view, opt) {
  const from = navSnap();
  try { history.replaceState(from, "", location.hash || ("#" + from.view)); } catch (e) {}   // remember the current tab / section / filter before leaving
  if (opt && opt.link) { state.navBack.push(from); if (state.navBack.length > 8) state.navBack.shift(); } else state.navBack = [];
  state.view = view; try { localStorage.setItem("hbp-view", view); } catch (e) {}
  try { history.pushState(Object.assign(navSnap(), { y: 0 }), "", "#" + view); } catch (e) {}
  window.scrollTo(0, 0); render();
}
function goBack() { const s = state.navBack.pop(); if (s) navApply(s); }
window.addEventListener("popstate", e => {
  const s = e.state; if (!s || !s.view) return;
  const top = state.navBack[state.navBack.length - 1];
  if (top && top.view === s.view && top.mTab === s.mTab) state.navBack.pop();
  navApply(s);
});
try { history.replaceState(navSnap(), "", location.hash || ("#" + state.view)); } catch (e) {}
/* copy to clipboard (works on file:// too) */
async function copyText(txt) {
  try { await navigator.clipboard.writeText(txt); toast(L("已复制：", "Copied: ") + txt); return; } catch (e) {}
  const ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); toast(L("已复制：", "Copied: ") + txt); } catch (e) { toast(L("复制失败，请手动选择文字复制", "Copy failed, please select text manually")); }
  ta.remove();
}
function drawNav() {
  const sup = Object.keys(state.suppliers).length, mk = masterCounts();
  const tdN = todoCount();
  const items = [
    ["ref", "1", L("参考库", "Reference Cards"), L("四套色卡数字版 · 查找对照", "4 Physical Card Decks · Lookup"), fmtN(SYS.RAL.count + SYS.PMC.count + SYS.PMU.count + SYS.FHI.count)],
    ["master", "2", L("内部标准色库", "Master Library"), tdN ? L("公司标准色 · 待办 " + tdN + " 项", "Master Colours · " + tdN + " To-Do") : L("企业内部颜色标准 " + (NM ? NM.meta.version : "V1.0"), "ColorStd Standard " + (NM ? NM.meta.version : "V1.0")), mk.usable === mk.total ? `${mk.usable}<small> ${L("个标准色", "colours")}</small>` : `${mk.usable}<small> / ${mk.total} ${L("可用", "usable")}</small>`],
    ["sup", "3", L("供应商色库", "Supplier Libraries"), L("按工厂整理 · 一键出 PPT", "By Factory · Export PPT/Excel"), sup]
  ];
  $("#nav").innerHTML = items.map(([k, n, t, s, c]) => `<button type="button" class="${state.view === k ? "on" : ""}" data-go="${k}"><span class="n">${n}</span><span><b>${t}</b><small>${s}</small></span><span class="cnt">${c}</span></button>`).join("");
  $$("#nav [data-go]").forEach(b => b.onclick = () => { go(b.dataset.go); });
}
function draw() {
  drawNav();
  const sn = $("#screenNote");
  if (sn) sn.innerHTML = `<span>ℹ</span><span>${esc(isEn() ? SCREEN_NOTE.en : SCREEN_NOTE.zh)}</span>`;
  const top = state.navBack[state.navBack.length - 1], bb = $("#backbar");
  if (bb) { bb.innerHTML = top ? `<button type="button" class="backchip" id="backBtn">${L("← 返回：", "← Back: ")}${esc(navLabel(top))}</button>` : ""; if (top) $("#backBtn").onclick = goBack; }
  const v = $("#view");
  if (state.view === "ref") drawRef(v);
  else if (state.view === "master") drawMaster(v);
  else if (state.view === "sup") drawSup(v);
  else drawStd(v);
  drawTray();
}
