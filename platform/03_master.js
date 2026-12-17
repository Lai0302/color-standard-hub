/* ===== 03 内部标准色库 (company master library) =====
   v1.13 · 双语 · Web HEX（内容组）· 屏幕仅供参考 · 采购收集 · 寄色样确认 ===== */

const STAGES = [
  ["pending", "待补号", "有色名和参照色，标准色号待采购收集工厂色卡后确定", "warn"],
  ["candidate", "待确认", "已挂卡号，等 QA 对实体色卡确认", "cand"],
  ["approved", "已入库", "QA 已确认卡号，可以正式使用", "ok"],
  ["sealed", "已封样", "应用记录里已经有实物封样号", "seal"],
  ["issued", "已下发", "已进入供应商色库", "brand"]
];
const STAGE = Object.fromEntries(STAGES.map(s => [s[0], s]));
STAGE.retired = ["retired", "已停用", "不再使用", "gray"];
const USABLE = ["approved", "sealed", "issued"];
const NAMING = {
  "CS-B46": "建议并入 CS-B20 藏青蓝 Navy Blue",
  "CS-B48": "建议并入 CS-B18 酒红色 Wine Red",
  "CS-B49": "建议并入 CS-B18 酒红色 Wine Red",
  "CS-B38": "多见于装饰灯串，建议改为灯光色温属性，不作为涂层颜色",
  "CS-B45": "多见于装饰灯串，建议改为灯光色温属性，不作为涂层颜色",
  "CS-B47": "并入 CS-A08 奶油色 Cream，还是保留独立（RAL 1013）"
};

function stageLabel(k) {
  if (isEn() && STAGE_EN[k]) return STAGE_EN[k][0];
  return (STAGE[k] || STAGE.candidate)[1];
}
function stageDesc(k) {
  if (isEn() && STAGE_EN[k]) return STAGE_EN[k][1];
  return (STAGE[k] || STAGE.candidate)[2];
}

/* ---------- small helpers ---------- */
function refPill(ref, sys) {
  if (!ref) return "";
  const r = refGet(sys, ref.code);
  return `<span class="refp ${ref.status === "confirmed" ? "" : "cand"}" title="${ref.status === "confirmed" ? L("已确认", "Confirmed") : L("待确认", "Pending QA")}"><i style="background:${r ? r.hex : "#ccc"}"></i>${esc(trackLabel(ref))}${(ref.alt || []).length && !ref.altNote ? ` <span class="muted">/ ${esc(ref.alt.join(" / "))}</span>` : ""}</span>`;
}
function quadHTML(m, cls) {
  return `<span class="${cls || "q4"}">${TRACKS.map(tr => { const ref = m.refs && m.refs[tr], hx = mTrackHex(m, tr); return `<i style="background:${hx || "transparent"}" class="${hx ? "" : "none"}" title="${esc(trackTL(tr) + (ref ? "：" + trackLabel(ref) : L("：无", ": None")))}"></i>`; }).join("")}</span>`;
}
function coreClass(c) {
  const a = ANCHOR[c.code] || {};
  const txt = String(a.ral || c.physicalRef || "") + " " + String(a.tcx || "");
  const rals = [...new Set([...txt.matchAll(/\b(\d{4})\b(?![-\d])/g)].map(m => m[1]).filter(x => refGet("RAL", x)))];
  const tcxs = [...new Set([...txt.matchAll(/(\d{2}-\d{4})/g)].map(m => m[1]).filter(x => refGet("FHI", x)))];
  if (!rals.length && !tcxs.length) return { kind: "none", label: L("暂无建议卡号", "No suggested card"), rals, tcxs, st: a.st || "" };
  return { kind: "suggest", label: L("仅有建议号", "Suggested only"), rals, tcxs, st: a.st || "" };
}
const sugText = k => k.rals.map(x => "RAL " + x).concat(k.tcxs.map(x => x + " TCX")).join(" / ");
const codeLab = codeLabOf;
const trackSys = tr => TRACK_SYS[tr] || "FHI";
/* v2.0: 取消预留 49 色占位池，内部标准色库仅展示已有工厂/采购实证的真实颜色 */
function poolList() { return []; }
const poolFam = c => c.webGroup === "Metallic Golds" ? "Metallic Gold" : c.webGroup;
function pendingTracks(m) { return TRACKS.filter(t => m.refs && m.refs[t] && m.refs[t].status !== "confirmed"); }
function stageTag(k) { const s = STAGE[k] || STAGE.candidate; return `<span class="tag ${s[3]}" title="${esc(stageDesc(k))}">${esc(stageLabel(k))}</span>`; }

/* ---------- application records (颜色 × 材料 / 工艺) ---------- */
function mApps(m) {
  if (!m) return [];
  if (Array.isArray(m.apps)) return m.apps;
  const sp = m.spec || {}, pp = m.people || {};
  const has = sp.mat || (sp.deltaE != null && sp.deltaE !== "") || m.projectNo || m.repSku || m.productDesc || pp.qa || pp.purchasing || pp.buyer;
  if (!has) return [];
  return [{ id: "a-legacy", mat: sp.mat || "", process: sp.process || "", deltaE: sp.deltaE == null || sp.deltaE === "" ? null : +sp.deltaE, sealNo: "", projectNo: m.projectNo || "", repSku: m.repSku || "", productDesc: m.productDesc || "", people: { qa: pp.qa || "", purchasing: pp.purchasing || "", buyer: pp.buyer || "" }, note: "" }];
}
function normalizeApps(d) { d.apps = clone(mApps(d)); delete d.spec; delete d.projectNo; delete d.repSku; delete d.productDesc; delete d.people; return d; }
const appType = a => a && a.mat ? a.mat.split(":")[0] : "";
function appMatProc(a) {
  const type = appType(a), t = type ? stdType(type) : null;
  if (!t) return L("未指定材料", "Unspecified material");
  const mKey = a.mat.split(":")[1];
  const mLb = optLabelL(type, "materials", mKey, optLabel(t.materials, mKey));
  const pLb = a.process ? optLabelL(type, "processes", a.process, optLabel(t.processes, a.process)) : "";
  return mLb + (pLb ? " · " + pLb : "");
}
const appDE = a => a && a.deltaE != null && a.deltaE !== "" ? "ΔE00 ≤ " + Number(a.deltaE).toFixed(1) : "";
function appDEStd(a) {
  if (appDE(a)) return appDE(a);
  const type = appType(a); if (!type || !stdType(type)) return "";
  const s = suggestDE(type, a.process || "", "", ""); return s && s.v ? "ΔE00 ≤ " + s.v : "";
}
function appBrief(a) { const type = appType(a); return [type ? typeL(type) : "", appMatProc(a), appDEStd(a), a.sealNo ? L("封样 ", "Seal ") + a.sealNo : ""].filter(Boolean).join(" · "); }
function mStage(m) {
  if (m.status === "retired") return "retired";
  if (!TRACKS.some(t => m.refs && m.refs[t])) return "pending";
  if (m.status !== "approved") return "candidate";
  if (mUsage(m.id).length) return "issued";
  if (mApps(m).some(a => a.sealNo)) return "sealed";
  return "approved";
}
function masterCounts() {
  const all = mList(), pool = poolList(), st = new Map(all.map(m => [m.id, mStage(m)]));
  const c = { pending: pool.length, retired: 0 }; STAGES.forEach(s => { if (s[0] !== "pending") c[s[0]] = 0; });
  st.forEach(k => { c[k] = (c[k] || 0) + 1; });
  const total = all.length - c.retired + pool.length, usable = USABLE.reduce((s, k) => s + c[k], 0);
  return { all, pool, st, c, total, usable };
}

/* ---------- 待办: grouped by role ---------- */
function todoGroups() {
  const ms = mList().filter(m => m.status !== "retired"), pool = poolList(), g = [];
  const cards = []; ms.forEach(m => pendingTracks(m).forEach(t => cards.push({ m, t })));
  g.push({ id: "cards", roles: ["qa"], kind: "cards", rows: cards, title: L("新卡号确认", "Confirm Attached Cards"), desc: L("新挂上的卡号由 QA 对照公司实体色卡确认；确认后颜色自动转为“已入库”。", "QA verifies attached card numbers against physical cards to approve.") });
  const smps = samplesList().filter(s => s.status !== "approved");
  g.push({ id: "samples", roles: ["purchasing"], kind: "samples", rows: smps, title: L("无色库供应商寄色样与线下对卡", "Colour Samples & Offline Card Match"), desc: L("无标准色卡的供应商寄送实体色样 → 采购办收样 → 线下对照实体色卡比对现有内部标准色库（可并入现有色、新建标准色，或无卡号时签发 CS 厂标）。", "Factories without cards send physical samples → Purchasing logs receipt → Offline card-match against Master Library (merge existing, create new, or issue CS sample no.).") });
  const nmKeys = NM ? NM.colours.filter(c => c.cert !== "定稿").map(c => [c.code, `${c.cert}：${c.act}${nmIsStd(c) ? " · 标准名 " + c.std + " / " + c.stdZh : " · " + c.std.replace("→ ", "")}`]) : Object.entries(NAMING);
  const naming = nmKeys.map(([hb, note]) => { const m = ms.find(x => x.hb === hb); return m ? { m, note } : null; }).filter(Boolean);
  g.push({ id: "naming", roles: ["buyer"], kind: "naming", rows: naming, title: NM ? L("命名待处理", "Pending Naming") : L("待定名", "Pending Naming"), desc: L("标准名有变更申请的颜色，按「标准 V1.0」的管理与变更流程处理。", "Follow Standard V1.0 naming governance.") });
  const me = state.me.role;
  return g.map((x, i) => Object.assign(x, { i, mine: x.roles.includes(me) })).sort((a, b) => (b.mine - a.mine) || (a.i - b.i));
}
const todoCount = () => todoGroups().reduce((s, g) => s + g.rows.length, 0);

/* ---------- page ---------- */
function flowHTML(k) {
  const pct = k.total ? Math.round(k.usable / k.total * 100) : 0;
  return `<div class="flow" id="mFlow">
    <button type="button" data-stage="all" class="${state.mStage === "all" ? "on" : ""}"><b>${k.total + (k.c.retired || 0)}</b><span>${L("全部", "All")}</span></button>
    ${STAGES.filter(([s]) => !["pending", "candidate"].includes(s) || k.c[s]).map(([s, , , c], i) => `${i ? '<i class="arr" aria-hidden="true">›</i>' : '<i class="sep"></i>'}<button type="button" data-stage="${s}" class="st-${c} ${state.mStage === s ? "on" : ""}" title="${esc(stageDesc(s))}"><b>${k.c[s] || 0}</b><span>${esc(stageLabel(s))}</span></button>`).join("")}
    ${k.c.retired ? `<i class="sep"></i><button type="button" data-stage="retired" class="${state.mStage === "retired" ? "on" : ""}"><b>${k.c.retired}</b><span>${esc(stageLabel("retired"))}</span></button>` : ""}
    <div class="flow-sum">${L("可正式使用", "Usable")} <b>${k.usable}</b> / ${k.total} ${L("色", "colours")}<span class="bar"><i style="width:${pct}%"></i></span><small>${L("已入库 + 已封样 + 已下发", "Approved + Sealed + Issued")}</small></div>
  </div>`;
}
function mCardHTML(m, st) {
  const q = TRACKS.filter(tr => m.refs && m.refs[tr]);
  const whx = mWebHex(m);
  const isOk = USABLE.includes(st);
  const pills = [
    refPill(m.refs && m.refs.hard, "RAL"),
    refPill(m.refs && m.refs.coated, "PMC"),
    refPill(m.refs && m.refs.textile, "FHI")
  ].filter(Boolean).slice(0, 3).join("");
  return `<button type="button" class="mc st-${st}" data-mid="${m.id}">
    <span class="sw" style="background:${mHex(m)}">
      ${!isOk && st !== "retired" ? `<span class="st-pill">${esc(stageLabel(st))}</span>` : ""}
      <span class="hex-ov">${esc(whx)}</span>
      ${q.length > 1 ? quadHTML(m) : ""}
    </span>
    <span class="bd">
      <span class="hb"><span><i class="sdot ${isOk ? "ok" : "cand"}"></i><b>${esc(m.hb)}</b></span><span>${esc(whx)}</span></span>
      <span class="nm">${esc(isEn() ? m.nameEn : m.nameZh)}<small>${esc(isEn() ? m.nameZh : m.nameEn)}</small></span>
      <span class="refs">${pills}</span>
    </span>
  </button>`;
}
function poolCardHTML(c) {
  const k = coreClass(c), sg = sugText(k);
  return `<button type="button" class="mc pool" data-pool="${esc(c.code)}"><span class="sw" style="background:${c.hex}"></span>
    <span class="bd"><span class="hb">${esc(c.code)} ${stageTag("pending")}</span><span class="nm" style="display:block">${esc(isEn() ? c.nameEn : c.nameZh)}<small>${esc(isEn() ? c.nameZh : c.nameEn)}</small></span>
    <span class="refs"><span class="hexpill">HEX ${esc(String(c.hex || "").toUpperCase())}</span><span class="sugg">${sg ? L("建议 ", "Sug ") + esc(sg) : L("暂无建议卡号", "No card")}</span></span>
    <span class="use" style="display:block">${NM ? (nmBadge(c.code) ? nmBadge(c.code) + " · " : "") : (NAMING[c.code] ? `<span class="warn-t">${L("待定名", "Naming")}</span> · ` : "")}SKU ${fmtN(c.skuCount)}</span></span></button>`;
}
function drawMaster(v) {
  const K = masterCounts(), groups = todoGroups(), todoN = groups.reduce((s, g) => s + g.rows.length, 0);
  const tab = ["todo", "std", "collection", "samples"].includes(state.mTab) ? state.mTab : "browse";
  const isMoreTab = ["todo", "std", "collection"].includes(tab);
  const moreLabel = tab === "todo" ? L("更多 · 待办", "More · To-Do") : tab === "std" ? L("更多 · 标准 V1.0", "More · Std V1.0") : tab === "collection" ? L("更多 · 收集归档", "More · Archive") : L("更多", "More");
  const smpPend = typeof samplesPendingCount === "function" ? samplesPendingCount() : 0;
  const collN = typeof collRepliedBadge === "function" ? collRepliedBadge() : 0;

  const head = `<div class="mhead">
    <div class="seg mtabs" id="mTab">
      <button type="button" data-tab="browse" class="${tab === "browse" ? "on" : ""}">${L("标准色库", "Library")}<small>${K.total}</small></button>
      <button type="button" data-tab="samples" class="${tab === "samples" ? "on" : ""}">${L("色样确认", "Samples")}<small>${smpPend}</small></button>
    </div>
    <div class="dd" id="mMoreDd">
      <button type="button" class="btn ${isMoreTab ? "" : "ghost"}" id="mMoreBtn" style="${isMoreTab ? "border-color:var(--brand-200);color:var(--brand);background:var(--brand-50)" : ""}">${esc(moreLabel)} ▾</button>
      <div class="dd-menu" style="left:0;right:auto">
        <button type="button" data-tab="todo" class="${tab === "todo" ? "on" : ""}"><span>${L("待办事项", "To-Do Backlog")}</span><small>${todoN}</small></button>
        ${NM ? `<button type="button" data-tab="std" class="${tab === "std" ? "on" : ""}"><span>${L("命名规范 V1.0", "Standard V1.0")}</span><small>V1.0</small></button>` : ""}
        <div class="dd-sep"></div>
        <button type="button" data-tab="collection" class="${tab === "collection" ? "on" : ""}"><span>${L("12/09 采购收集归档", "12/09 Survey Archive")}</span><small>${collN}</small></button>
        <button type="button" id="mGoStd"><span>${L("检验标准（金属/塑料/布料）", "Inspection Standards")}</span><small>3</small></button>
      </div>
    </div>
    <span class="sp"></span>
    ${state.ro ? "" : `<button class="btn pri" type="button" id="mNewColour">${L("＋ 新增颜色", "+ New Colour")}</button>`}
    <div class="dd" id="mActDd">
      <button type="button" class="btn" id="mActBtn">${L("导出 / 工具 ▾", "Export ▾")}</button>
      <div class="dd-menu">
        <button type="button" id="mXlsx"><span>${L("导出内部标准色库 Excel", "Export Master Excel")}</span><small>.xlsx</small></button>
        <button type="button" id="mPpt"><span>${L("导出内部标准色库 PPT", "Export Master PPT")}</span><small>.pptx</small></button>
        ${state.ro ? "" : `<div class="dd-sep"></div><button type="button" id="mFromRef"><span>${L("从参考库选卡入库", "Pick from Reference")}</span></button>`}
      </div>
    </div>
  </div>`;

  if (tab === "std") {
    v.innerHTML = head + stdTabHTML();
  } else if (tab === "collection") {
    drawCollectionTab(v, head);
  } else if (tab === "samples") {
    drawSamplesTab(v, head);
  } else if (tab === "todo") {
    v.innerHTML = head + `<p class="small muted" style="margin:0 0 12px">${L("按角色列出待处理事项。", "Action items by role.")}${roleL(state.me.role) ? L(` 当前身份：<b>${roleL(state.me.role)}</b>`, ` Signed in as <b>${roleL(state.me.role)}</b>`) : ""}</p>` + todoHTML(groups);
  } else {
    const q = state.mQ.trim().toLowerCase();
    let items = K.all.filter(m => m.status !== "retired").map(m => ({ m, hb: m.hb, st: K.st.get(m.id), fam: m.family }));
    if (state.mType !== "all") items = items.filter(x => x.m && typeHasCard(x.m, state.mType));
    if (q) items = items.filter(x => [x.m.hb, x.m.nameZh, x.m.nameEn, mWebHex(x.m), rgbStr(mWebHex(x.m)), ...TRACKS.map(tr => x.m.refs && x.m.refs[tr] ? trackLabel(x.m.refs[tr]) + " " + x.m.refs[tr].code + " " + (x.m.refs[tr].alt || []).join(" ") : "")].concat(mApps(x.m).map(a => [a.projectNo, a.repSku, a.sealNo].join(" ")), nmHaystack(x.m.hb)).join(" ").toLowerCase().includes(q));
    const famBase = items;
    const usableCnt = items.filter(x => USABLE.includes(x.st)).length;
    const candCnt = items.filter(x => x.st === "candidate").length;
    if (state.mStage === "usable") items = items.filter(x => USABLE.includes(x.st));
    else if (state.mStage !== "all") items = items.filter(x => x.st === state.mStage);
    if (state.mFam !== "all") items = items.filter(x => x.fam === state.mFam);
    items.sort((a, b) => String(a.hb).localeCompare(String(b.hb), "en", { numeric: true }));
    const famsUsed = FAMILIES.filter(f => famBase.some(x => x.fam === f.id));

    v.innerHTML = head + `
    <div class="mbar">
      ${searchBox("mQ", L("搜 HB 色号、色名、HEX、RAL / PANTONE 卡号…", "Search HB code, name, HEX, RAL / PANTONE…"), state.mQ)}
      <div class="seg" id="mStFlt">
        <button type="button" data-st="all" class="${state.mStage === "all" ? "on" : ""}">${L("全部", "All")}<small>${famBase.length}</small></button>
        <button type="button" data-st="usable" class="${state.mStage === "usable" ? "on" : ""}">${L("已入库", "Approved")}<small>${usableCnt}</small></button>
        <button type="button" data-st="candidate" class="${state.mStage === "candidate" ? "on" : ""}">${L("待确认", "Pending")}<small>${candCnt}</small></button>
      </div>
      <select class="f" id="mType" style="width:auto">
        <option value="all">${L("全部材质", "All Materials")}</option>
        ${TYPES.map(k => `<option value="${k}" ${state.mType === k ? "selected" : ""}>${esc(typeL(k))} (${k === "textile" ? "TCX" : k === "plastic" ? "C/U" : "RAL"})</option>`).join("")}
      </select>
      <select class="f" id="mFamSel" style="width:auto">
        <option value="all">${L("全部色系", "All Families")}</option>
        ${famsUsed.map(f => `<option value="${f.id}" ${state.mFam === f.id ? "selected" : ""}>${esc(isEn() ? f.en : f.zh)} (${famBase.filter(x => x.fam === f.id).length})</option>`).join("")}
      </select>
    </div>
    ${items.length ? `<div class="mgrid">${items.map(x => mCardHTML(x.m, x.st)).join("")}</div>` : `<div class="empty card">${L("没有符合条件的颜色。", "No matching colours.")}${state.mStage !== "all" || state.mFam !== "all" || state.mType !== "all" || q ? ` <a href="#" id="mReset">${L("清除筛选", "Reset")}</a>` : ""}</div>`}`;

    $("#mType").onchange = e => { state.mType = e.target.value; render(); };
    $("#mFamSel").onchange = e => { state.mFam = e.target.value; render(); };
    $$("#mStFlt [data-st]").forEach(b => b.onclick = () => { state.mStage = b.dataset.st; render(); });
    bindSearch($("#mQ"), val => { if (val === state.mQ) return; const pos = $("#mQ").selectionStart; state.mQ = val; draw(); refocus("#mQ", pos); });
    $$(".mc[data-mid]").forEach(b => b.onclick = () => openMaster(b.dataset.mid));
    if ($("#mReset")) $("#mReset").onclick = e => { e.preventDefault(); state.mStage = "all"; state.mFam = "all"; state.mType = "all"; state.mQ = ""; render(); };
  }

  $$("[data-tab]", v).forEach(b => b.onclick = () => {
    state.mTab = b.dataset.tab;
    try { localStorage.setItem("hbp-mtab", state.mTab); } catch (e) {}
    render();
  });
  const toggleDd = (btnSel, ddSel) => {
    const btn = $(btnSel, v), dd = $(ddSel, v);
    if (btn && dd) btn.onclick = e => {
      e.stopPropagation();
      const was = dd.classList.contains("open");
      $$(".dd.open").forEach(el => el.classList.remove("open"));
      if (!was) dd.classList.add("open");
    };
  };
  toggleDd("#mMoreBtn", "#mMoreDd");
  toggleDd("#mActBtn", "#mActDd");
  if ($("#mNewColour")) $("#mNewColour").onclick = () => openNewMasterWizard();
  if ($("#mGoStd")) $("#mGoStd").onclick = () => { $$(".dd.open").forEach(el => el.classList.remove("open")); go("std", { link: true }); };
  if ($("#mFromRef")) $("#mFromRef").onclick = () => go("ref", { link: true });
  if ($("#mPpt")) $("#mPpt").onclick = () => { $$(".dd.open").forEach(el => el.classList.remove("open")); exportMasterPPT(); };
  if ($("#mXlsx")) $("#mXlsx").onclick = () => { $$(".dd.open").forEach(el => el.classList.remove("open")); exportMasterXlsx(); };
  if (tab === "todo") bindTodo(v);
  if (tab === "std") bindStdTab(v);
}

/* ---------- v3.0 新品开发颜色确定流程图（双轨可视化 + 公共盘协同） ---------- */
function drawSopTab(v, headHTML) {
  v.innerHTML = headHTML + `
  <div class="fc-wrap">
    <div class="fc-start">
      <b>${L("新品开发启动：采购在供应商处选定 / 购入待开发新品实体", "Start: Purchasing Selects / Acquires New Product Sample at Supplier")}</b>
      <small>${L("由采购与 QA 围绕实物样品共同开展颜色确认，杜绝口头描述或仅凭照片定色", "Purchasing & QA jointly confirm colour from the physical product — never from photos or verbal descriptions")}</small>
    </div>
    <div class="fc-arr" aria-hidden="true">↓</div>
    <div class="fc-fork">
      <div class="fc-diamond">◇ ${L("核心分支判定：该供应商是否具备对应的标准实体色卡？（RAL K7 / PANTONE C·U / TCX）", "Decision: Does the supplier have matching physical colour cards? (RAL K7 / PANTONE C·U / TCX)")}</div>
    </div>

    <div class="fc-branches">
      <!-- Track 1: Smooth standard flow -->
      <section class="fc-track t-ok">
        <div class="fc-th">
          <span class="tag ok">${L("流程一 · 常规顺利流程", "Track 1 · Standard Flow")}</span>
          <b>${L("工厂有标准实体色卡", "Supplier Has Physical Cards")}</b>
        </div>

        <div class="fc-node">
          <div class="nt"><span class="num">1</span>${L("QA + 采购共同确认实体色卡号", "QA + Purchasing Confirm Physical Card Code")}</div>
          <p>${L("对照新品实物与公司实体色卡（金属 RAL K7 / 塑料光面 PANTONE C / 塑料哑面 PANTONE U / 布料 PANTONE TCX），共同确定该订单所使用的实体色卡号。", "Compare the physical product against physical card decks to confirm the exact order card code(s).")}</p>
        </div>
        <div class="fc-arr" aria-hidden="true">↓</div>

        <div class="fc-node">
          <div class="nt"><span class="num">2</span>${L("在平台色库匹配对应官方 RGB / HEX 与订单全色", "Look Up Official RGB / HEX & All Order Colours in Library")}</div>
          <p>${L("在「参考库」或「内部标准色库」输入实体色卡号，找到对应的标准色与官方校准 RGB / HEX，逐一确认整个订单的所有颜色；若库内尚无该色，先通过「＋ 新增颜色」向导查重入库。", "Locate the card in Reference / Master Library to get its official calibrated RGB/HEX and verify all order colours. If not yet in Master, add via the New Colour Wizard.")}</p>
          <div class="nact">
            <button type="button" class="btn sm" id="fcGoRef">${L("查参考库色卡", "Open Reference")}</button>
            ${state.ro ? "" : `<button type="button" class="btn sm" id="fcAddColor">${L("＋ 新增/查重入库", "+ Add / Check Dup")}</button>`}
          </div>
        </div>
        <div class="fc-arr" aria-hidden="true">↓</div>

        <div class="fc-node">
          <div class="nt"><span class="num">3</span>${L("进入「供应商色库」汇总并生成该工厂 PPT", "Compile in Supplier Library & Export Factory PPT")}</div>
          <p>${L("将订单已确认的全部颜色录入对应工厂色库，完善材质、工艺、光泽度、ΔE 色差与适用产品后，一键导出该工厂的标准色卡 PPT。", "Add all confirmed order colours to the factory's Supplier Library and export the bilingual Factory Colour Standard PPT.")}</p>
          <div class="nact">
            <button type="button" class="btn sm pri" id="fcGoSup">${L("进入供应商色库生成 PPT", "Go to Supplier Library → PPT")}</button>
          </div>
        </div>
        <div class="fc-arr" aria-hidden="true">↓</div>

        <div class="fc-node hl-ok">
          <div class="nt"><span class="num">4</span>${L("工厂 PPT 一式三份留存并强制执行", "Keep Factory PPT in 3 Copies & Enforce")}</div>
          <div class="fc-tri">
            <div><b>${L("① 采购留存", "① Purchasing")}</b><small>${L("下单、跟单与对账依据", "PO & follow-up baseline")}</small></div>
            <div><b>${L("② 系统 / 公共盘", "② System / Drive")}</b><small>${L("留在本平台版本与公共盘归档", "Saved in system & shared drive")}</small></div>
            <div><b>${L("③ 交付供应商", "③ Supplier")}</b><small>${L("工厂端严格按此标准生产", "Binding production standard")}</small></div>
          </div>
          <p style="margin-top:8px;color:#1F6E5A"><b>${L("执行原则：", "Binding Rule: ")}</b>${L("已确认的色卡标准必须严格按此执行；如大货生产后出现较大色差，按后续颜色异常追责制度处理。", "Production must strictly match confirmed standards; significant post-production colour deviations follow accountability rules.")}</p>
        </div>
      </section>

      <!-- Track 2: No-card supplier sample flow -->
      <section class="fc-track t-smp">
        <div class="fc-th">
          <span class="tag cand">${L("流程二 · 无色卡工厂流程", "Track 2 · No-Card Factory Flow")}</span>
          <b>${L("实物剪样留样 + 内部评定色卡号", "Physical Swatch + Internal Card Rating")}</b>
        </div>

        <div class="fc-node">
          <div class="nt"><span class="num">1</span>${L("依据实体产品剪取 / 留出实物色样", "Cut / Retain Physical Colour Sample from Product")}</div>
          <p>${L("若工厂没有对应标准色卡，直接从实体产品剪取或留出实物色样（布样 ≥10×10cm / 喷粉板 / 注塑片），工厂端后续只严格按照该实物色样生产操作。", "When a factory has no card deck, cut/retain a physical swatch from the product. The factory produces strictly to this physical sample.")}</p>
          <div class="nact">
            ${state.ro ? "" : `<button type="button" class="btn sm" id="fcNewSmp">${L("＋ 发起色样登记", "+ Log Sample Request")}</button>`}
          </div>
        </div>
        <div class="fc-arr" aria-hidden="true">↓</div>

        <div class="fc-node hl-smp">
          <div class="nt"><span class="num">2</span>${L("实物色样一式三份留存", "Physical Colour Sample Kept in 3 Copies")}</div>
          <div class="fc-tri">
            <div><b>${L("① 存档", "① Archive")}</b><small>${L("公司标准库封存留底", "Master archive copy")}</small></div>
            <div><b>${L("② 采购 & QA 确认", "② Purchasing & QA")}</b><small>${L("采购办与 QA 联合确认留存", "Joint sign-off copy")}</small></div>
            <div><b>${L("③ 留给工厂", "③ Factory")}</b><small>${L("工厂端只按此色样操作", "Factory production copy")}</small></div>
          </div>
        </div>
        <div class="fc-arr" aria-hidden="true">↓</div>

        <div class="fc-node">
          <div class="nt"><span class="num">3</span>${L("内部记录双标记：色样号 + 内部色卡号 → 选定电子色卡号", "Internal Record: Dual Codes → Official Electronic HEX / RGB")}</div>
          <div class="fc-req">
            <div><b>${L("内部留档记录必须做到以下两点：", "Internal record MUST complete both points:")}</b></div>
            <div>① <b>${L("同时标记「色样号」和「内部评定实体色卡号」", "Mark BOTH Sample No. & Internal Physical Card Code")}</b>：${L("在系统中既记录色样编号（CS-YYYY-工厂-序号），又由内部在标准光源箱下对照实体色卡评定出最接近的实体色卡号。", "Record both CS-YYYY-SUP-DEMO and the internally rated physical card code (RAL/PANTONE).")}</div>
            <div>② <b>${L("按实际色样色卡号选出「电子色卡号（官方 RGB/HEX）」", "Select Official Electronic Card HEX/RGB from Matched Card")}</b>：${L("系统依据内部评定的实体色卡号自动匹配官方 sRGB（HEX + RGB），最大程度减少网页端和跨屏查看时的色彩显示偏差。", "System auto-binds the matched card's official sRGB (HEX + RGB) to minimise web display drift.")}</div>
          </div>
          <div class="nact">
            <button type="button" class="btn sm pri" id="fcGoMatch">${L("前往「色样确认」做线下对卡与双标记", "Open Samples → Offline Card Match")}</button>
          </div>
        </div>
        <div class="fc-arr" aria-hidden="true">↓</div>

        <div class="fc-node">
          <div class="nt"><span class="num">4</span>${L("自动比对现有色库（并入 / 新建）并同步工厂 PPT", "Auto-Compare Master (Merge / Create) & Export Factory PPT")}</div>
          <p>${L("录入内部评定实体色卡号后，平台自动计算与现有内部标准色库的 ΔE00：可归入现有标准色则一键并入，否则一键新建标准色入库；同步至工厂色库后生成工厂 PPT（一式三份留存）。", "Platform computes ΔE00 vs existing Master colours (1-click Merge or Create New), links to Supplier Library, and exports the 3-copy Factory PPT.")}</p>
        </div>
      </section>
    </div>
  </div>

  <div class="card panel" style="margin-bottom:14px">
    <h4 style="margin:0 0 8px;font-size:14px">${L("公司公共盘部署与多人协同规范", "Company Shared Drive Deployment & Collaboration Guide")}</h4>
    <div class="degrid">
      <div><h5>${L("1. 公共盘日常查色 / 定色", "1. Daily Lookup on Shared Drive")}</h5><ul><li><span>${L("推荐打开方式", "How to Open")}</span><span>Chrome / Edge</span></li><li><span>${L("查色与核对", "Lookup")}</span><span>${L("参考库 + 内部标准色库", "Reference + Master")}</span></li></ul></div>
      <div><h5>${L("2. 新增色与色样数据同步", "2. Data Sync & Backup")}</h5><ul><li><span>${L("单机文件协同", "Offline HTML")}</span><span>${L("右上角「数据备份」导出/合并 JSON", "Export/Merge JSON via Backup")}</span></li><li><span>${L("内网多人实时版", "LAN Multi-User")}</span><span>${L("运行 server.js 局域网实时同步", "Run server.js for real-time sync")}</span></li></ul></div>
      <div><h5>${L("3. 确认结果归档（一式三份）", "3. Archiving (3 Copies)")}</h5><ul><li><span>${L("工厂 PPT 留存", "Factory PPT")}</span><span>${L("采购 / 系统公共盘 / 供应商", "Purchasing / Drive / Factory")}</span></li><li><span>${L("无色卡实物色样", "Physical Swatch")}</span><span>${L("存档 / 采购QA / 工厂", "Archive / Pur+QA / Factory")}</span></li></ul></div>
    </div>
    <p class="small muted" style="margin:10px 0 0">${L("官方 sRGB 校准说明：平台内 RAL K7（RAL Digital sRGB）、PANTONE C/U（Pantone Connect sRGB）、PANTONE FHI（Pantone FHI sRGB）均已校准为官方网页色值，有效降低屏幕色差；但受不同显示器硬件差异影响，大货打样与来料验收仍须以实体色卡或封存实物色样为准。", "Official sRGB Calibration: All RAL K7, PANTONE C/U and FHI TCX entries are mapped to official sRGB values to minimise screen drift, while physical cards / archived physical swatches remain the binding QC reference.")}</p>
  </div>`;
  if ($("#sopNewColour", v)) $("#sopNewColour", v).onclick = () => openNewMasterWizard();
  if ($("#sopGoSamples", v)) $("#sopGoSamples", v).onclick = () => { state.mTab = "samples"; try { localStorage.setItem("hbp-mtab", "samples"); } catch (e) {} render(); };
  if ($("#sopGoSup", v)) $("#sopGoSup", v).onclick = () => go("sup", { link: true });
  if ($("#fcGoRef", v)) $("#fcGoRef", v).onclick = () => go("ref", { link: true });
  if ($("#fcAddColor", v)) $("#fcAddColor", v).onclick = () => openNewMasterWizard();
  if ($("#fcGoSup", v)) $("#fcGoSup", v).onclick = () => go("sup", { link: true });
  if ($("#fcNewSmp", v)) $("#fcNewSmp", v).onclick = () => { state.mTab = "samples"; try { localStorage.setItem("hbp-mtab", "samples"); } catch (e) {} render(); setTimeout(() => openNewSampleModal(), 60); };
  if ($("#fcGoMatch", v)) $("#fcGoMatch", v).onclick = () => { state.mTab = "samples"; try { localStorage.setItem("hbp-mtab", "samples"); } catch (e) {} render(); };
}

/* ---------- v2.0 引导式「新增颜色 / 查重并入」向导 ---------- */
function unusedV10Names() {
  if (!NM || !NM.colours) return [];
  const used = new Set(mList().map(m => m.hb));
  return NM.colours.filter(c => nmIsStd(c) && !used.has(c.code));
}
function lintV10Name(zh, en) {
  const msgs = [];
  if (en) {
    if (/\bgray\b/i.test(en)) msgs.push({ lv: "err", t: L("英文拼写请用英式 Grey，不要用 Gray", "Use British spelling 'Grey' instead of 'Gray'") });
    if (/\d/.test(en)) msgs.push({ lv: "err", t: L("英文色名中不能包含色卡编号或数字", "Do not include card numbers or digits in colour name") });
    if (/\b(matt|matte|gloss|glossy|high gloss|satin|sand|brushed)\b/i.test(en)) msgs.push({ lv: "warn", t: L("光泽/质感词（Matt/Gloss 等）请填在表面效果栏，不要写入色名", "Put gloss/texture terms (Matt/Gloss) in Finish, not in colour name") });
    if (/[\/\\_\-\(\)]/.test(en)) msgs.push({ lv: "warn", t: L("英文色名请只用单个空格分隔，不要使用斜杠/连字符", "Use single spaces only; avoid slashes or hyphens") });
  }
  if (zh) {
    if (!zh.endsWith("色")) msgs.push({ lv: "warn", t: L("中文标准名建议以「色」结尾（如：深棕色、芥末黄色）", "Chinese standard name should end with '色'") });
    if (/[\/\\（）()]/.test(zh)) msgs.push({ lv: "warn", t: L("中文名请保持唯一，不要含斜杠或括号备注", "Keep one clean Chinese name without slashes or brackets") });
  }
  return msgs;
}
function openNewMasterWizard(preset) {
  const p = preset || {};
  let picked = p.ref || null;
  let step = picked ? 2 : 1;
  let sys = picked ? picked.sys : (p.sys || "RAL");
  let cardQ = "";
  const unusedNM = unusedV10Names();
  const initHb = p.hb || nextNewHb();
  const initFam = p.family || (picked ? (HUE2FAM[picked.fam] || "Grey") : "Grey");
  const initHex = (picked ? picked.hex : (p.hex || "#808080")).toUpperCase();
  const form = {
    hb: initHb,
    fam: initFam,
    zh: p.nameZh || (picked && picked.zh ? (picked.zh.endsWith("色") ? picked.zh : picked.zh + "色") : ""),
    en: p.nameEn || (picked ? (picked.en || "") : ""),
    status: p.defaultStatus || "candidate",
    source: p.source || (picked ? L("参考库选入 ", "Picked from Reference ") + today() : L("新色开发入库 ", "New colour dev ") + today()),
    note: p.note || "",
    webHex: initHex,
    webHexSource: picked ? `${refLabel(picked)} · ${officialSrcL(picked.sys)}` : ""
  };

  const renderModal = () => {
    const prog = `<div class="wiz-prog">
      <span class="${step === 1 ? "on" : "done"}"><i>${step === 1 ? "1" : "✓"}</i>${L("选择标准色卡", "Pick Card")}</span>
      <b></b>
      <span class="${step === 2 ? "on" : ""}"><i>2</i>${L("确认名称并入库", "Confirm & Save")}</span>
    </div>`;

    if (step === 1) {
      const cardList = refFilter(sys, cardQ, "all", "code").slice(0, 90).map(r => `<button type="button" class="pk" data-wcard="${r.key}"><i class="sq" style="background:${r.hex}"></i><span><b>${esc(sys === "FHI" ? r.code : refLabel(r))}</b><small>${esc(isEn() ? (r.en || r.zh) : (r.zh || r.en)) || r.hex}</small></span></button>`).join("") || `<span class="muted small">${L("没有匹配色卡，可试试输入纯数字（如 7016）", "No matching card")}</span>`;
      openModal(`<div class="dh"><h3>${p.title || L("新增颜色到内部标准色库", "Add New Colour")}</h3><button class="x" data-mclose>×</button></div>
      <div class="db">
        ${prog}
        <div class="row" style="margin-bottom:10px">
          <div class="seg" id="wzSys">
            ${[["RAL", "RAL K7 · " + L("金属", "Metal")], ["PMC", "PANTONE C · " + L("光面", "Gloss")], ["PMU", "PANTONE U · " + L("哑面", "Matte")], ["FHI", "PANTONE TCX · " + L("布料", "Textile")]].map(([k, l]) => `<button type="button" data-wsys="${k}" class="${sys === k ? "on" : ""}">${l}</button>`).join("")}
          </div>
          ${searchBox("wzCardQ", L("搜卡号或色名：7016、108、16-1526…", "Search code or name…"), cardQ, "min-width:190px")}
        </div>
        <div class="pickl" id="wzCardList" style="max-height:340px">${cardList}</div>
      </div>
      <div class="df"><span class="small muted">${L("点击任意色卡即进入下一步，系统将自动匹配官方 RGB 并查重。", "Click any card to continue (auto official RGB & duplicate check).")}</span><span class="sp"></span><button class="btn" data-mclose>${L("取消", "Cancel")}</button></div>`, md => {
        const pickCard = r => {
          if (!r) return;
          picked = r;
          if (!p.nameZh) form.zh = r.zh ? (r.zh.endsWith("色") ? r.zh : r.zh + "色") : "";
          if (!p.nameEn) form.en = r.en || "";
          if (!p.family) form.fam = HUE2FAM[r.fam] || form.fam;
          form.webHex = r.hex.toUpperCase();
          form.webHexSource = `${refLabel(r)} · ${officialSrcL(r.sys)}`;
          step = 2;
          renderModal();
        };
        $$("#wzSys [data-wsys]", md).forEach(b => b.onclick = () => { sys = b.dataset.wsys; cardQ = ""; renderModal(); });
        bindSearch($("#wzCardQ", md), val => {
          cardQ = val;
          const list = refFilter(sys, cardQ, "all", "code").slice(0, 90);
          $("#wzCardList", md).innerHTML = list.map(r => `<button type="button" class="pk" data-wcard="${r.key}"><i class="sq" style="background:${r.hex}"></i><span><b>${esc(sys === "FHI" ? r.code : refLabel(r))}</b><small>${esc(isEn() ? (r.en || r.zh) : (r.zh || r.en)) || r.hex}</small></span></button>`).join("") || `<span class="muted small">${L("没有匹配色卡", "No matching card")}</span>`;
          $$("[data-wcard]", md).forEach(b => b.onclick = () => pickCard(REF.map.get(b.dataset.wcard)));
        }, 100);
        $$("[data-wcard]", md).forEach(b => b.onclick = () => pickCard(REF.map.get(b.dataset.wcard)));
        setTimeout(() => { if ($("#wzCardQ", md)) $("#wzCardQ", md).focus(); }, 30);
      });
      return;
    }

    /* Step 2: Confirm & Save */
    const track = SYS_TRACK[picked.sys] || "textile";
    const closeHits = findMasterNearestByLab(picked.lab, track, 3, picked.code).filter(h => h.exact || h.dE <= 3.5);
    const lints = lintV10Name(form.zh, form.en);
    const dupHTML = closeHits.length ? `<div class="match-box" style="margin:0 0 12px">
      <h4>${L("⚠ 检测到现有色库已有相近色（优先并入可避免重复建色）", "⚠ Close match found in Master Library (prefer merging)")}</h4>
      ${closeHits.map(h => {
        const cls = h.exact ? "exact" : "near";
        const badge = h.exact ? `<span class="tag ok">${L("精确同号", "Exact")}</span>` : `<span class="tag cand">ΔE ${h.dE.toFixed(1)}</span>`;
        return `<div class="match-hit ${cls}">
          <span class="pair"><i style="background:${picked.hex}"></i><i style="background:${h.compareHex}"></i></span>
          <div class="info"><b>${esc(h.m.hb)}</b> ${esc(isEn() ? h.m.nameEn : h.m.nameZh)} ${badge} <span class="muted small">${h.trackHasCard ? esc(h.trackCardLabel) : L("该材质轨道空缺", "Track empty")}</span></div>
          ${p.createOnly ? "" : `<button type="button" class="btn sm pri" data-wmerge="${h.m.id}">${h.exact ? L("打开现有色", "Open") : L("直接并入", "Merge")}</button>`}
        </div>`;
      }).join("")}
    </div>` : `<div class="small" style="color:var(--green);margin:0 0 12px">✓ ${L("已自动比对现有内部标准色库：无相近重复色，可直接新建入库。", "Auto-checked vs Master Library: no close duplicate found.")}</div>`;

    openModal(`<div class="dh"><h3>${p.title || L("新增颜色到内部标准色库", "Add New Colour")}</h3><button class="x" data-mclose>×</button></div>
    <div class="db">
      ${prog}
      <div class="hexbox" style="margin:0 0 12px">
        <span class="sq" style="background:${form.webHex}"></span>
        <div class="grow">
          <div><b class="mono" style="font-size:15px">${esc(refLabel(picked))}</b> <span class="tag gray">${esc(trackSL(track))}</span> <span class="tag brand mono">${esc(form.hb)}</span></div>
          <div class="small muted">${esc(refName(picked) || "—")} · <span class="mono">${esc(form.webHex)} · ${rgbStr(form.webHex)}</span> · ${esc(officialSrcL(picked.sys))}</div>
        </div>
        ${p.lockCard ? "" : `<button type="button" class="btn sm" id="wzBack1">${L("换一张卡", "Change")}</button>`}
      </div>
      ${dupHTML}
      <div class="form3">
        <div><label>${L("标准中文名 *", "Chinese Name *")}</label><input class="f" id="wzZh" value="${esc(form.zh)}" placeholder="${L("如：深棕色", "e.g. 深棕色")}"></div>
        <div><label>${L("标准英文名 *", "English Name *")}</label><input class="f" id="wzEn" value="${esc(form.en)}" placeholder="e.g. Dark Brown"></div>
        <div><label>${L("所属色系 *", "Family *")}</label><select class="f" id="wzFam">${FAMILIES.map(f => `<option value="${f.id}" ${f.id === form.fam ? "selected" : ""}>${esc(isEn() ? f.en : f.zh)}</option>`).join("")}</select></div>
      </div>
      <div id="wzLint">${lints.length ? `<ul class="nmchk">${lints.map(x => `<li class="${x.lv}"><b>${x.lv === "err" ? "!" : "i"}</b><span>${esc(x.t)}</span></li>`).join("")}</ul>` : ""}</div>
      <details class="wiz-adv">
        <summary>${L("更多选项（自定义 HB 编号 / 选用 V1.0 预留名 / 入库状态 / 备注 / 调整 HEX）", "Advanced options (HB Code / V1.0 preset / Status / Notes / HEX)")}</summary>
        <div class="form" style="margin-top:10px">
          ${unusedNM.length ? `<div class="full"><label>${L("快速带入未入库的 V1.0 标准名（可选）", "Quick-fill unused V1.0 name (optional)")}</label><select class="f" id="wzV10Pick"><option value="">${L("— 自动分配新号 " + nextNewHb() + " —", "— Auto " + nextNewHb() + " —")}</option>${unusedNM.map(c => `<option value="${esc(c.code)}" ${form.hb === c.code ? "selected" : ""}>${esc(c.code)} · ${esc(c.stdZh)} · ${esc(c.std)}</option>`).join("")}</select></div>` : ""}
          <div><label>${L("公司色号 HB Code", "HB Code")}</label><input class="f mono" id="wzHb" value="${esc(form.hb)}"></div>
          <div><label>${L("入库状态", "Status")}</label><select class="f" id="wzSt"><option value="candidate" ${form.status === "candidate" ? "selected" : ""}>${L("待确认（待 QA 复核）", "Pending QA")}</option><option value="approved" ${form.status === "approved" ? "selected" : ""}>${L("已入库（已核对实体卡）", "Approved")}</option></select></div>
          <div><label>${L("网页 HEX（默认官方 sRGB）", "Web HEX (Official sRGB)")}</label><div class="row" style="flex-wrap:nowrap;gap:6px"><input type="color" id="wzHexPick" value="${esc(form.webHex)}" style="width:40px;height:34px;padding:2px;border:1px solid var(--line);border-radius:7px;background:#fff"><input class="f mono" id="wzHex" value="${esc(form.webHex)}" style="flex:1"></div></div>
          <div><label>${L("来源", "Source")}</label><input class="f" id="wzSrc" value="${esc(form.source)}"></div>
          <div class="full"><label>${L("备注", "Notes")}</label><input class="f" id="wzNote" value="${esc(form.note)}" placeholder="${L("可选：首用工厂或 SKU", "Optional: factory or SKU")}"></div>
        </div>
      </details>
    </div>
    <div class="df">
      ${p.lockCard ? `<button class="btn" data-mclose>${L("取消", "Cancel")}</button>` : `<button class="btn" type="button" id="wzPrev">${L("← 上一步", "← Back")}</button>`}
      <span class="sp"></span>
      <button class="btn pri" type="button" id="wzSave">${L("确认加入内部标准色库", "Add to Master Library")}</button>
    </div>`, md => {
      const grab = () => {
        if ($("#wzHb", md)) form.hb = $("#wzHb", md).value.trim();
        if ($("#wzFam", md)) form.fam = $("#wzFam", md).value;
        if ($("#wzZh", md)) form.zh = $("#wzZh", md).value.trim();
        if ($("#wzEn", md)) form.en = $("#wzEn", md).value.trim();
        if ($("#wzSt", md)) form.status = $("#wzSt", md).value;
        if ($("#wzSrc", md)) form.source = $("#wzSrc", md).value.trim();
        if ($("#wzNote", md)) form.note = $("#wzNote", md).value.trim();
        if ($("#wzHex", md)) { const v = $("#wzHex", md).value.trim().toUpperCase(); form.webHex = v.startsWith("#") ? v : "#" + v; }
      };
      const updateLint = () => {
        grab();
        const ls = lintV10Name(form.zh, form.en);
        $("#wzLint", md).innerHTML = ls.length ? `<ul class="nmchk">${ls.map(x => `<li class="${x.lv}"><b>${x.lv === "err" ? "!" : "i"}</b><span>${esc(x.t)}</span></li>`).join("")}</ul>` : "";
      };
      $("#wzZh", md).oninput = updateLint;
      $("#wzEn", md).oninput = updateLint;
      if ($("#wzBack1", md)) $("#wzBack1", md).onclick = () => { grab(); step = 1; renderModal(); };
      if ($("#wzPrev", md)) $("#wzPrev", md).onclick = () => { grab(); step = 1; renderModal(); };
      if ($("#wzV10Pick", md)) $("#wzV10Pick", md).onchange = e => {
        grab();
        const c = unusedNM.find(x => x.code === e.target.value);
        if (c) {
          form.hb = c.code; form.zh = c.stdZh; form.en = c.std;
          const fm = FAMILIES.find(f => f.id === c.fam || f.en === c.fam || f.zh === c.fam);
          if (fm) form.fam = fm.id;
        } else { form.hb = nextNewHb(); }
        renderModal();
      };
      const hxIn = $("#wzHex", md), hxPk = $("#wzHexPick", md);
      if (hxPk && hxIn) {
        hxPk.oninput = () => { hxIn.value = hxPk.value.toUpperCase(); form.webHex = hxIn.value; };
        hxIn.oninput = () => { const v = hxIn.value.trim().toUpperCase(); if (/^#[0-9A-F]{6}$/.test(v)) { hxPk.value = v; form.webHex = v; } };
      }
      $$("[data-wmerge]", md).forEach(b => b.onclick = async () => {
        const mid = b.dataset.wmerge, target = state.master[mid];
        if (!target || !picked) return;
        const ex = target.refs && target.refs[track];
        if (ex && ex.code === picked.code) {
          closeModal(); closeDrawer();
          if (p.onMerged) await p.onMerged(mid, target, picked);
          else { state.mTab = "browse"; go("master", { link: true }); setTimeout(() => openMaster(mid), 100); }
          return;
        }
        const doc = normalizeApps(clone(target)); doc.refs = doc.refs || {};
        const newRef = { system: TRACK_STORE[track], code: picked.code, status: form.status === "approved" ? "confirmed" : "candidate", alt: ex && ex.code && ex.code !== picked.code ? [ex.code].concat(ex.alt || []).filter(x => x !== picked.code) : [], source: form.source || (L("向导并入 ", "Merged via wizard ") + today()) };
        if (newRef.status === "confirmed") newRef.confirmedAt = today();
        doc.refs[track] = newRef;
        if (doc.status === "candidate" && newRef.status === "confirmed" && !pendingTracks(doc).length) doc.status = "approved";
        withHistory(doc, histEntry(L("并入卡号", "Attach/Merge Card"), `${trackTL(track)} ${refLabel(picked)}${ex && ex.code ? " (原: " + ex.code + ")" : ""}`));
        await dbSet("master", mid, doc); state.master[mid] = doc;
        closeModal(); closeDrawer(); render();
        toast(`${L("已并入 ", "Merged into ")}${doc.hb} (${refLabel(picked)})`);
        if (p.onMerged) await p.onMerged(mid, doc, picked);
        else { state.mTab = "browse"; go("master", { link: true }); setTimeout(() => openMaster(mid), 100); }
      });
      $("#wzSave", md).onclick = async () => {
        grab();
        if (!/^CS-[A-Z]?\d{2,3}$/.test(form.hb)) { toast(L("公司色号格式应类似 CS-N001 或 CS-B19", "HB Code format should be like CS-N001")); return; }
        if (mList().some(x => x.hb === form.hb)) { toast(L("色号 " + form.hb + " 已存在", "HB Code " + form.hb + " already exists")); return; }
        if (!form.zh || !form.en) { toast(L("请填写标准中文名和英文名", "Please enter Chinese and English names")); return; }
        if (!/^#[0-9A-F]{6}$/.test(form.webHex)) { toast(L("Web HEX 格式须为 #RRGGBB", "Web HEX must be #RRGGBB")); return; }
        const cardSt = form.status === "approved" ? "confirmed" : "candidate";
        const refObj = { system: TRACK_STORE[track], code: picked.code, status: cardSt, alt: [], source: form.source || (L("新色开发 ", "New colour ") + today()) };
        if (cardSt === "confirmed") refObj.confirmedAt = today();
        const nmHit = unusedNM.find(c => c.code === form.hb);
        const coreHit = (CORE.ab || []).find(c => c.code === form.hb);
        const id = (coreHit && coreHit.id) || ("hb-" + form.hb.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
        const doc = {
          hb: form.hb, nameZh: form.zh, nameEn: form.en, family: form.fam,
          tier: (coreHit && coreHit.tier) || (nmHit ? nmHit.tier || "N" : "N"),
          source: form.source || L("新色开发入库", "New colour onboarding"),
          hex: form.webHex, webHex: form.webHex,
          webHexSource: form.webHexSource || `${refLabel(picked)} · ${officialSrcL(picked.sys)}`,
          status: form.status,
          refs: Object.fromEntries(TRACKS.map(t => [t, t === track ? refObj : null])),
          apps: [],
          sku: coreHit ? coreHit.skuCount : 0, skuPct: coreHit ? coreHit.skuPct : 0,
          topFac: coreHit ? coreHit.topFac : "", topCat: coreHit ? coreHit.topCat : "",
          note: form.note, createdAt: nowISO(), updatedAt: nowISO(),
          history: [histEntry(L("新建标准色", "Created"), `${refLabel(picked)} (${cardSt === "confirmed" ? L("已确认", "Confirmed") : L("待确认", "Pending")}) · ${form.webHex}`)]
        };
        await dbSet("master", id, doc);
        state.master[id] = doc;
        closeModal(); closeDrawer(); render();
        toast(L("已加入内部标准色库：", "Added to Master Library: ") + `${doc.hb} ${doc.nameZh}`);
        if (p.onCreated) await p.onCreated(id, doc, picked);
        else { state.mTab = "browse"; go("master", { link: true }); setTimeout(() => openMaster(id), 120); }
      };
      setTimeout(() => { if ($("#wzZh", md) && !form.zh) $("#wzZh", md).focus(); }, 30);
    });
  };
  renderModal();
}

function todoHTML(groups) {
  const empty = groups.filter(g => !g.rows.length);
  return groups.filter(g => g.rows.length).map(g => {
    const open = state.todoOpen[g.id], rows = g.rows, shown = open ? rows : rows.slice(0, 6);
    return `<section class="card todo ${g.mine ? "mine" : ""}" data-tg="${g.id}"><header>
      <p class="h2">${esc(g.title)}<span class="cnt ${rows.length ? "" : "zero"}">${rows.length}</span>${g.roles.map(r => `<span class="tag gray">${esc(roleL(r))}</span>`).join(" ")}${g.mine ? ` <span class="tag brand">${L("与你相关", "Yours")}</span>` : ""}</p>
      <p class="sub">${esc(g.desc)}</p></header>
      <div class="tlist">${shown.map(r => todoRow(g.kind, r)).join("")}</div>${rows.length > 6 ? `<button class="btn sm ghost tmore" type="button" data-tmore="${g.id}">${open ? L("收起", "Collapse") : L("展开全部 " + rows.length + " 项", "Show all " + rows.length)}</button>` : ""}
    </section>`;
  }).join("") + (empty.length === groups.length ? `<div class="card empty">✓ ${L("当前没有待办。新颜色补卡号、新卡号确认、寄色样确认会出现在这里。", "All clear! No pending tasks.")}</div>` : empty.length ? `<p class="todo-clear">✓ ${L("已清空：", "Cleared: ")}${empty.map(g => esc(g.title)).join("　·　")}</p>` : "");
}
function todoRow(kind, r) {
  const ro = state.ro;
  const nameM = m => `<a href="#" class="tn" data-open="${m.id}"><span class="sq" style="background:${mHex(m)}"></span><span><b class="mono">${esc(m.hb)}</b> ${esc(isEn() ? m.nameEn : m.nameZh)} <span class="muted">${esc(isEn() ? m.nameZh : m.nameEn)}</span></span></a>`;
  const nameP = c => `<a href="#" class="tn" data-openpool="${esc(c.code)}"><span class="sq hatch" style="background:${c.hex}"></span><span><b class="mono">${esc(c.code)}</b> ${esc(isEn() ? c.nameEn : c.nameZh)} <span class="muted">${esc(isEn() ? c.nameZh : c.nameEn)}</span></span></a>`;
  if (kind === "cards") {
    const { m, t } = r, ref = m.refs[t], sys = trackSys(t), opts = [ref.code].concat(ref.alt || []);
    return `<div class="trow">${nameM(m)}<span class="tmeta">${esc(trackTL(t))}：${opts.map(c => { const rr = refGet(sys, c); return `<span class="refp"><i style="background:${rr ? rr.hex : "#ccc"}"></i>${esc(codeLab(sys, c))}</span>`; }).join(" ")}${opts.length > 1 ? ` <span class="muted">${L("二选一", "Pick 1")}</span>` : ""}</span>
      ${ro ? "" : `<span class="acts">${opts.map(c => `<button type="button" class="edit" data-conf="${m.id}|${t}|${esc(c)}">${opts.length > 1 ? L("选定", "Pick") : L("确认", "Confirm")} ${esc(codeLab(sys, c))}</button>`).join("")}</span>`}</div>`;
  }
  if (kind === "samples") {
    const m = r.masterId ? state.master[r.masterId] : null;
    const stepBtn = r.status === "need_sample" || r.status === "redo"
      ? `<button type="button" class="edit" data-tsmp="${r.id}|send">${L("登记寄出", "Log Shipment")}</button>`
      : r.status === "in_transit"
      ? `<button type="button" class="edit" data-tsmp="${r.id}|receive">${L("采购办收样", "Log Receipt")}</button>`
      : `<button type="button" class="edit" data-tsmp="${r.id}|match">${L("线下对卡判定", "Offline Card Match")}</button>`;
    return `<div class="trow">${m ? nameM(m) : `<span class="tn"><b class="mono">${esc(r.hb)}</b> ${esc(isEn() ? (r.nameEn || "") : (r.nameZh || ""))}</span>`}<span class="tmeta"><b class="mono">${esc(r.supplierCode)}</b> (${esc(r.buyer || "—")}) · ${sampleStageTag(r.status)} · ${esc(r.reportedCode || L("无卡号", "No card"))}</span>${ro ? "" : `<span class="acts">${stepBtn}<button type="button" data-tsmpopen="${r.id}">${L("详情", "Detail")}</button></span>`}</div>`;
  }
  if (kind === "naming") return `<div class="trow">${r.m ? nameM(r.m) : nameP(r.c)}<span class="tmeta">${esc(r.note)}</span><span class="acts"><button type="button" ${r.m ? `data-open="${r.m.id}"` : `data-openpool="${esc(r.c.code)}"`}>${L("查看", "View")}</button></span></div>`;
  if (kind === "pool") { const k = coreClass(r), sg = sugText(k); return `<div class="trow">${nameP(r)}<span class="tmeta">${sg ? L("建议 ", "Sug ") + esc(sg) : L("暂无建议卡号", "No card")} · SKU ${fmtN(r.skuCount)} · ${L("主力厂", "Top")} ${esc(String(r.topFac || "—").split("；").slice(0, 2).join("；"))}</span>${ro ? "" : `<span class="acts"><button type="button" class="edit" data-addcore="${esc(r.code)}">${L("选卡号入库", "Attach Card")}</button></span>`}</div>`; }
  if (kind === "noapp") return `<div class="trow">${nameM(r)}<span class="tmeta">${TRACKS.map(tr => r.refs[tr] && trackLabel(r.refs[tr])).filter(Boolean).map(esc).join(" · ")}</span>${ro ? "" : `<span class="acts"><button type="button" class="edit" data-newapp="${r.id}">${L("＋ 新增应用记录", "+ Add App Record")}</button></span>`}</div>`;
  const { m, a } = r;
  return `<div class="trow">${nameM(m)}<span class="tmeta">${esc(appBrief(a))}${a.projectNo ? " · " + L("项目 ", "Proj ") + esc(a.projectNo) : ""}</span>${ro ? "" : `<span class="acts"><button type="button" class="edit" data-editapp="${m.id}|${a.id}">${appDE(a) ? L("填封样号", "Add Seal") : L("填写色差", "Add ΔE")}</button></span>`}</div>`;
}
function bindTodo(v) {
  $$("[data-tmore]", v).forEach(b => b.onclick = () => { state.todoOpen[b.dataset.tmore] = !state.todoOpen[b.dataset.tmore]; render(); });
  $$("[data-open]", v).forEach(a => a.onclick = e => { e.preventDefault(); openMaster(a.dataset.open); });
  $$("[data-openpool]", v).forEach(a => a.onclick = e => { e.preventDefault(); openPool(a.dataset.openpool); });
  $$("[data-conf]", v).forEach(b => b.onclick = () => { const [mid, t, c] = b.dataset.conf.split("|"); confirmCard(mid, t, c); });
  $$("[data-tsmp]", v).forEach(b => b.onclick = () => { const [sid, act] = b.dataset.tsmp.split("|"); openSampleStepModal(sid, act); });
  $$("[data-tsmpopen]", v).forEach(b => b.onclick = () => openSampleDetail(b.dataset.tsmpopen));
  $$("[data-addcore]", v).forEach(b => b.onclick = () => addCoreToMaster(b.dataset.addcore));
  $$("[data-newapp]", v).forEach(b => b.onclick = () => openAppEditor(b.dataset.newapp, null));
  $$("[data-editapp]", v).forEach(b => b.onclick = () => { const [mid, aid] = b.dataset.editapp.split("|"); openAppEditor(mid, aid); });
}

/* ---------- immediate actions ---------- */
async function saveMasterNow(mid, d) {
  d.updatedAt = nowISO(); await dbSet("master", mid, d); state.master[mid] = d; render();
  if ($("#drawer").classList.contains("on") && $("#drawer").dataset.mid === mid) openMaster(mid, true);
}
async function confirmCard(mid, track, code) {
  const cur = state.master[mid]; if (!cur || !cur.refs || !cur.refs[track]) return;
  const sys = trackSys(track), ref = cur.refs[track], opts = [ref.code].concat(ref.alt || []);
  const ok = await confirmBox(L(
    `把 <b>${esc(cur.hb)} ${esc(cur.nameZh)}</b> 的${trackTL(track)}卡号确认为 <b>${esc(codeLab(sys, code))}</b>？${opts.length > 1 ? `<br><span class="muted">另一个卡号会从备选中移除。</span>` : ""}<br><span class="muted">请先对照公司实体色卡。</span>`,
    `Confirm ${esc(trackTL(track))} card <b>${esc(codeLab(sys, code))}</b> for <b>${esc(cur.hb)} ${esc(cur.nameEn)}</b>?<br><span class="muted">Verify against the physical colour card first.</span>`
  ), L("确认卡号", "Confirm Card"));
  if (!ok) return;
  const d = normalizeApps(clone(cur)), t = d.refs[track];
  t.code = code; t.alt = []; t.status = "confirmed"; t.confirmedAt = today();
  withHistory(d, histEntry(L("确认卡号", "Confirm Card"), opts.length > 1 ? `${codeLab(sys, code)} (from ${opts.map(c => codeLab(sys, c)).join(" / ")})` : codeLab(sys, code)));
  let promoted = false;
  if (d.status === "candidate" && !pendingTracks(d).length) { d.status = "approved"; promoted = true; withHistory(d, histEntry(L("入库", "Approved"), L("卡号全部确认，自动转为已入库", "All cards confirmed; status set to Approved"))); }
  await saveMasterNow(mid, d);
  toast(`${d.hb} ${L("已确认", "confirmed")} ${codeLab(sys, code)}${promoted ? L("，转为“已入库”", " (Approved)") : ""}`);
}
async function attachCardNow(mid, track) {
  const cur = state.master[mid]; if (!cur) return;
  const sys = trackSys(track), r = await pickRef(sys, ""); if (!r) return;
  const d = normalizeApps(clone(cur)); d.refs = d.refs || {};
  d.refs[track] = { system: TRACK_STORE[track], code: r.code, status: "candidate", alt: [], source: L("手动选择 ", "Manual pick ") + today() };
  withHistory(d, histEntry(L("挂卡号", "Attach Card"), codeLab(sys, r.code) + L("（待确认）", " (Pending QA)")));
  await saveMasterNow(mid, d); toast(`${d.hb} ${L("已挂", "attached")} ${codeLab(sys, r.code)}`);
}

/* ---------- 待补号 colour: view + add with card number ---------- */
function openPool(code) {
  const c = (CORE.ab || []).find(x => x.code === code); if (!c) return;
  if (mList().some(m => m.hb === code)) { const m = mList().find(m => m.hb === code); openMaster(m.id); return; }
  const n = NM ? nmOf(code) : null;
  if (n && !nmIsStd(n)) {
    const tgt = (n.act.match(/CS-[AB]\d+/) || [])[0], tm = tgt ? nmLiveCard(tgt) : null;
    openDrawer(`<div class="dh"><h3>${esc(c.code)} · ${esc(c.nameZh)} <small class="muted">${esc(c.nameEn)}</small></h3><span class="tag gray">${n.act.startsWith("移出") ? L("已移出", "Removed") : L("已并入", "Merged")}</span><button class="x" data-close>×</button></div>
    <div class="db"><div class="bigsw" style="background:${tm ? mHex(tm) : c.hex};height:90px"><div class="cardlb"><b>${esc(c.code)}</b><span class="small muted">${tm ? esc(tm.hb + " " + tm.nameZh + " " + tm.nameEn) : esc(famL(poolFam(c)))}</span></div></div>${namingBlockHTML(c.code)}</div>
    <div class="df">${tm ? `<button class="btn pri" type="button" id="plGo">${L("查看", "View")} ${esc(tm.hb)} ${esc(isEn() ? tm.nameEn : tm.nameZh)}</button>` : ""}</div>`, el => {
      el.dataset.mid = "";
      if ($("#plGo", el)) $("#plGo", el).onclick = () => openMaster(tm.id);
    });
    return;
  }
  const k = coreClass(c);
  openDrawer(`<div class="dh"><h3>${esc(c.code)} · ${esc(c.nameZh)} <small class="muted">${esc(c.nameEn)}</small></h3>${stageTag("pending")}<button class="x" data-close>×</button></div>
  <div class="db">
    <div class="bigsw hatch" style="background:${c.hex};height:120px"><div class="cardlb"><b>${esc(c.code)}</b><span class="small muted">${esc(famL(poolFam(c)))} · ${L("屏幕参考色", "Screen Ref Only")}</span></div></div>
    ${NM ? namingBlockHTML(c.code) : (NAMING[c.code] ? `<div class="notice" style="margin-top:14px"><b>${L("待定名：", "Pending Naming:")}</b>${esc(NAMING[c.code])}</div>` : "")}
    <div class="sec"><h4>${L("为什么是“待补号”", "Why Pending Card")}</h4><p style="margin:0">${L("这个颜色属于 49 核心色，但还没有对应的公司实体色卡卡号。", "Part of the 49 core colours; awaiting physical card number assignment.")}</p>
      <dl class="dl"><dt>${L("建议卡号", "Suggested Card")}</dt><dd>${sugText(k) ? esc(sugText(k)) + `<br><span class="muted small">${esc(k.st || "")}</span>` : L("暂无，需向工厂确认粉号 / 染号", "None yet")}</dd>
      <dt>${L("分级 / SKU", "Tier / SKUs")}</dt><dd>${esc(c.tier || "")} · ${fmtN(c.skuCount)}${c.skuPct ? ` (${c.skuPct}%)` : ""}</dd>
      <dt>${L("主力工厂", "Top Factories")}</dt><dd class="small">${esc(c.topFac || "—")}</dd><dt>${L("主要品类", "Top Categories")}</dt><dd class="small">${esc(c.topCat || "—")}</dd></dl></div>
  </div>
  <div class="df">${state.ro ? "" : `<button class="btn pri" type="button" id="plAdd">${L("选卡号入库", "Attach Card")}</button>`}</div>`, el => {
    el.dataset.mid = "";
    if ($("#plAdd", el)) $("#plAdd", el).onclick = () => { closeDrawer(); addCoreToMaster(code); };
  });
}
async function addCoreToMaster(code) {
  const c = (CORE.ab || []).find(x => x.code === code); if (!c) return;
  const k = coreClass(c);
  const choice = await new Promise(res => {
    openModal(`<div class="dh"><h3>${esc(c.code)} ${esc(isEn() ? c.nameEn : c.nameZh)} ${L("入库", "Attach Card")}</h3><button class="x" data-mclose>×</button></div>
    <div class="db"><p style="margin-top:0">${L("先选这个颜色要挂的实体色卡卡号。", "Choose the card system to attach.")} ${L("锚定表建议：", "Anchor suggestion:")} <b>${esc(sugText(k)) || "—"}</b></p>
    <div class="notice">${L("建议号尚未经 QA 确认。入库后卡号为“待确认”，不会当作正式标准导出。", "Attached cards start as Pending QA until physically verified.")}</div></div>
    <div class="df"><button class="btn" data-mclose>${L("取消", "Cancel")}</button><span class="sp"></span>${TRACKS.map(tr => `<button class="btn ${tr === "hard" ? "pri" : ""}" data-cc="${TRACK_SYS[tr]}" type="button">${esc(trackTL(tr))}</button>`).join("")}</div>`, m => {
      $$("[data-cc]", m).forEach(b => b.onclick = () => res(b.dataset.cc));
      m.querySelectorAll("[data-mclose]").forEach(b => b.onclick = () => { closeModal(); res(null); });
    });
  });
  if (!choice) return;
  const r = await pickRef(choice, choice === "RAL" ? (k.rals[0] || "") : choice === "FHI" ? (k.tcxs[0] || "") : "");
  if (!r) return;
  const ctr = SYS_TRACK[choice], ref = { system: TRACK_STORE[ctr], code: r.code, status: "candidate", alt: [], source: L("核心色补号入库 ", "Core colour attach ") + today() };
  const doc = { hb: c.code, nameZh: c.nameZh, nameEn: c.nameEn, family: poolFam(c), tier: c.tier, source: "49 核心色（Salsify v4.0）", hex: String(c.hex || r.hex).toUpperCase(), webHex: String(c.hex || r.hex).toUpperCase(), status: "candidate", refs: Object.fromEntries(TRACKS.map(tr => [tr, tr === ctr ? ref : null])), apps: [], sku: c.skuCount, skuPct: c.skuPct, topFac: c.topFac, topCat: c.topCat, note: "", createdAt: nowISO(), updatedAt: nowISO(), history: [histEntry(L("创建", "Created"), codeLab(choice, r.code) + L("（待确认）", " (Pending)"))] };
  await dbSet("master", c.id, doc); state.master[c.id] = doc; toast(c.code + L(" 已加入内部标准色库（待确认）", " added to Master Library (Pending)")); render(); setTimeout(() => openMaster(c.id), 120);
}

/* ---------- history helpers ---------- */
function concreteMatOptions(val) {
  return `<option value="">${L("（请选择）", "(Select)")}</option>` + TYPES.map(k => { const t = stdType(k); if (!t) return ""; return `<optgroup label="${esc(TYPE_ZH[k] + " " + TYPE_EN[k])}">${t.materials.map(([mk, ml]) => `<option value="${k}:${mk}" ${val === k + ":" + mk ? "selected" : ""}>${esc(typeL(k))} · ${esc(optLabelL(k, "materials", mk, ml))}</option>`).join("")}</optgroup>`; }).join("");
}
function specText(sp) {
  if (!sp || !sp.mat) return "";
  const [type, mat] = sp.mat.split(":"), t = stdType(type) || {};
  return [typeL(type) + " · " + optLabelL(type, "materials", mat, optLabel(t.materials, mat)), sp.process ? optLabelL(type, "processes", sp.process, optLabel(t.processes, sp.process)) : "", sp.deltaE ? "ΔE00 ≤ " + Number(sp.deltaE).toFixed(1) : ""].filter(Boolean).join(" · ");
}
function peopleText(pp) { pp = pp || {}; return [[roleL("qa"), pp.qa], [roleL("purchasing"), pp.purchasing], [roleL("buyer"), pp.buyer]].filter(x => x[1]).map(x => x[0] + " " + x[1]).join("；"); }
function histEntry(action, detail) { return { at: nowISO(), by: whoAmI(), action, detail }; }
function withHistory(doc, entry) { doc.history = [entry].concat(doc.history || []).slice(0, 200); return doc; }
async function appendHistory(mid, action, detail) {
  if (!mid) return;
  const cur = state.master[mid]; if (!cur) return;
  try { await state.db.collection("master").doc(mid).set(withHistory(clone(cur), histEntry(action, detail))); } catch (e) {}
}
function diffMaster(a, b) {
  const out = [];
  const ref = r => r ? trackLabel(r) + (r.status === "confirmed" ? "（已确认）" : "（待确认）") : "无";
  const cmp = (label, x, y) => { if ((x || "") !== (y || "")) out.push(`${label}：${x || "空"} → ${y || "空"}`); };
  cmp("中文名", a.nameZh, b.nameZh); cmp("英文名", a.nameEn, b.nameEn); cmp("色系", famZh(a.family), famZh(b.family)); cmp("入库状态", (MASTER_STATUS[a.status] || [a.status])[0], (MASTER_STATUS[b.status] || [b.status])[0]);
  cmp("Web HEX", mWebHex(a), mWebHex(b));
  TRACKS.forEach(tr => cmp(TRACK_T[tr], ref((a.refs || {})[tr]), ref((b.refs || {})[tr])));
  if ((a.note || "") !== (b.note || "")) out.push("备注已修改");
  return out;
}
function diffApp(a, b) {
  const out = [], cmp = (label, x, y) => { if ((x || "") !== (y || "")) out.push(`${label}：${x || "空"} → ${y || "空"}`); };
  cmp("材料 / 工艺", a.mat ? TYPE_ZH[appType(a)] + " · " + appMatProc(a) : "", b.mat ? TYPE_ZH[appType(b)] + " · " + appMatProc(b) : "");
  cmp("允许色差", appDE(a), appDE(b)); cmp("封样号", a.sealNo, b.sealNo); cmp("项目号", a.projectNo, b.projectNo); cmp("代表 SKU", a.repSku, b.repSku);
  if ((a.productDesc || "") !== (b.productDesc || "")) out.push("产品描述已修改");
  cmp("负责人", peopleText(a.people), peopleText(b.people));
  if ((a.note || "") !== (b.note || "")) out.push("备注已修改");
  return out;
}
function histHTML(list, all) {
  const h = list || [];
  if (!h.length) return `<span class="muted">${L("还没有记录。", "No history yet.")}</span>`;
  const shown = all ? h : h.slice(0, 6);
  return `<ul class="hist">${shown.map(x => `<li><time>${esc(String(x.at).slice(0, 16).replace("T", " "))}</time><b>${esc(x.action)} <span class="muted" style="font-weight:400">· ${esc(x.by || "")}</span></b><span>${esc(x.detail || "")}</span></li>`).join("")}</ul>${!all && h.length > 6 ? `<button class="btn sm ghost" type="button" id="mdHistAll">${L("查看全部 " + h.length + " 条", "Show all " + h.length)}</button>` : ""}`;
}

/* ---------- application record editor ---------- */
function openAppEditor(mid, appId) {
  const m = state.master[mid]; if (!m) return;
  const src = appId ? mApps(m).find(a => a.id === appId) : null;
  if (appId && !src) return;
  const a = src ? clone(src) : { id: uidOf("a"), mat: "", process: "", deltaE: null, sealNo: "", projectNo: "", repSku: "", productDesc: "", people: { qa: "", purchasing: "", buyer: "" }, note: "" };
  a.people = Object.assign({ qa: "", purchasing: "", buyer: "" }, a.people || {});
  if (!src && state.me.name && state.me.role in a.people) a.people[state.me.role] = state.me.name;
  const grab = md => {
    const mat = $("#apMat", md).value, typeChanged = (mat.split(":")[0] || "") !== appType(a);
    a.mat = mat; a.process = typeChanged ? "" : $("#apPro", md).value;
    const de = $("#apDE", md).value; a.deltaE = de === "" ? null : Math.round(+de * 10) / 10;
    a.projectNo = $("#apProj", md).value.trim(); a.repSku = $("#apSku", md).value.trim(); a.productDesc = $("#apDesc", md).value;
    $$("[data-pp]", md).forEach(i => { a.people[i.dataset.pp] = i.value.trim(); });
    a.sealNo = $("#apSeal", md).value.trim(); a.note = $("#apNote", md).value.trim();
  };
  const paint = () => {
    const type = appType(a), t = type ? stdType(type) : null, sug = t ? suggestDE(type, a.process, "", "") : { v: null, parts: [] };
    const track = trackFor(type), miss = type && !typeHasCard(m, type);
    openModal(`<div class="dh"><h3>${src ? L("编辑", "Edit") : L("新增", "Add")} ${L("应用记录", "Application Record")} · ${esc(m.hb)} ${esc(isEn() ? m.nameEn : m.nameZh)}</h3><button class="x" data-mclose>×</button></div>
    <div class="db">
      <p class="muted small" style="margin-top:0">${L("一条应用记录 = 这个颜色用在一种材料 / 工艺上。", "One record per Material + Process usage.")}</p>
      <div class="form3">
        <div><label>${L("材料", "Material")}</label><select class="f" id="apMat">${concreteMatOptions(a.mat)}</select></div>
        <div><label>${L("工艺", "Process")}</label><select class="f" id="apPro" ${t ? "" : "disabled"}>${t ? `<option value="">${L("（未指定）", "(None)")}</option>` + t.processes.map(([k, l]) => `<option value="${k}" ${k === a.process ? "selected" : ""}>${esc(optLabelL(type, "processes", k, l))}</option>`).join("") : `<option value="">${L("先选材料", "Select material")}</option>`}</select></div>
        <div><label>${L("允许色差 ΔE00", "Max ΔE00")}</label><input class="f mono" id="apDE" type="number" step="0.1" min="0.1" value="${a.deltaE == null ? "" : a.deltaE}" placeholder="${sug.v ? L("标准 ", "Std ") + sug.v : ""}"></div>
      </div>
      ${t ? `<div class="rule">${L(`按检验标准 ΔE00 ≤ ${sug.v}（${sug.parts.join(" ")}）；不填写即按此值。`, `Default per Inspection Std: ΔE00 ≤ ${sug.v}.`)}</div>` : ""}
      ${miss ? `<div class="notice" style="margin-top:8px;background:#FDECE6;border-color:#F5C3B1;color:#8A2A0A">${esc(m.hb)} ${L("还没有", "has no ")}${type === "plastic" ? "PANTONE C / U" : trackTL(track)} ${L("卡号。若供应商无色库，可通过「色样确认」在供应商色库中绑定色样标准。", "card yet. Suppliers without cards can bind a Purchasing-approved sample.")}</div>` : ""}
      <div class="form" style="margin-top:12px">
        <div><label>${L("项目号", "Project No.")}</label><input class="f mono" id="apProj" value="${esc(a.projectNo)}" placeholder="P2026-0123"></div>
        <div><label>${L("代表 SKU", "Rep. SKU")}</label><input class="f mono" id="apSku" value="${esc(a.repSku)}" placeholder="3150123"></div>
        <div class="full"><label>${L("产品描述", "Product Description")}</label><textarea class="f" id="apDesc" rows="4">${esc(a.productDesc)}</textarea></div>
      </div>
      <div class="form3" style="margin-top:12px">${[["qa", roleL("qa")], ["purchasing", roleL("purchasing")], ["buyer", roleL("buyer")]].map(([k, l]) => `<div><label>${esc(l)}</label><input class="f" data-pp="${k}" value="${esc(a.people[k])}" placeholder="${L("姓名", "Name")}"></div>`).join("")}</div>
      <div class="form" style="margin-top:12px">
        <div><label>${L("封样号", "Seal No.")}</label><input class="f mono" id="apSeal" value="${esc(a.sealNo)}" placeholder="FS-2026-0001"></div>
        <div><label>${L("备注", "Notes")}</label><input class="f" id="apNote" value="${esc(a.note)}"></div>
      </div>
    </div>
    <div class="df">${src ? `<button class="btn danger" type="button" id="apDel">${L("删除这条", "Delete")}</button>` : ""}<span class="sp"></span><button class="btn" data-mclose>${L("取消", "Cancel")}</button><button class="btn pri" type="button" id="apOk">${L("保存", "Save")}</button></div>`, md => {
      $("#apMat", md).onchange = () => { grab(md); paint(); };
      $("#apPro", md).onchange = () => { grab(md); paint(); };
      $("#apOk", md).onclick = async () => {
        grab(md);
        if (!a.mat) { toast(L("请选择材料", "Please select material")); return; }
        if (a.deltaE != null && !(a.deltaE > 0)) { toast(L("允许色差需大于 0", "ΔE00 must be > 0")); return; }
        const d = normalizeApps(clone(state.master[mid]));
        if (src) {
          const ch = diffApp(src, a); if (!ch.length) { closeModal(); toast(L("没有修改", "No changes")); return; }
          d.apps = d.apps.map(x => x.id === a.id ? a : x);
          withHistory(d, histEntry(L("修改应用记录", "Update App"), `${typeL(appType(a))} · ${appMatProc(a)}：${ch.join("；")}`));
        } else { d.apps.push(a); withHistory(d, histEntry(L("新增应用记录", "Add App"), appBrief(a))); }
        closeModal(); await saveMasterNow(mid, d); toast(L("应用记录已保存", "Saved"));
      };
      if ($("#apDel", md)) $("#apDel", md).onclick = async () => {
        if (!(await confirmBox(L(`删除这条应用记录？<br><b>${esc(appBrief(src))}</b>`, `Delete application record?<br><b>${esc(appBrief(src))}</b>`), L("删除", "Delete")))) return;
        const d = normalizeApps(clone(state.master[mid])); d.apps = d.apps.filter(x => x.id !== src.id);
        withHistory(d, histEntry(L("删除应用记录", "Delete App"), appBrief(src))); await saveMasterNow(mid, d); toast(L("已删除", "Deleted"));
      };
    }, true);
  };
  paint();
}

/* ---------- colour detail ---------- */
function openMaster(id, keepScroll) {
  if (!state.master[id]) return;
  const prevTop = keepScroll && $("#drawer .db") ? $("#drawer .db").scrollTop : 0;
  const ro = state.ro;
  let mode = "view", histAll = false;
  let d = normalizeApps(clone(state.master[id])); d.refs = d.refs || {};
  const reset = () => { d = normalizeApps(clone(state.master[id])); d.refs = d.refs || {}; };

  const trackView = track => {
    const sys = trackSys(track), ref = d.refs[track], title = trackSL(track);
    if (!ref) return `<div class="trk" style="padding:7px 0"><span class="sq hatch-e" style="width:30px;height:30px;flex:none"></span><div class="grow"><span class="small muted">${esc(title)} · ${esc(SYS[sys].short)}</span><br><span class="small muted">${L("未挂卡号", "No card")}</span></div>${ro ? "" : `<span class="acts"><button type="button" data-tadd="${track}">${L("＋ 挂卡号", "+ Attach")}</button></span>`}</div>`;
    const r = refGet(sys, ref.code), ok = ref.status === "confirmed", opts = [ref.code].concat(ref.alt || []);
    const fs = track === "hard" ? SUP-DEMO(d.hb) : { n: 0 };
    return `<div class="trk${fs.n ? " clk" : ""}" style="padding:8px 0"${fs.n ? ` data-SUP-DEMO="${id}" title="${L("查看工厂在用产品", "View factory SKUs")}"` : ""}><span class="sq" style="width:32px;height:32px;flex:none;background:${r ? r.hex : "#ccc"}"></span><div class="grow">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span class="small muted">${esc(title)}</span><b class="mono" style="font-size:14px">${esc(trackLabel(ref))}</b><span class="tag ${ok ? "ok" : "cand"}">${ok ? L("已确认", "Confirmed") : L("待确认", "Pending")}</span></div>
      <div class="small muted" style="margin-top:2px">${r ? `<span class="mono">${r.hex.toUpperCase()} · ${rgbStr(r.hex)}</span>` : ""}${refName(r) ? " · " + esc(refName(r)) : ""}${(ref.alt || []).length ? ` · ${L("备选", "Alt")}: ${ref.alt.map(a => esc(codeLab(sys, a))).join(" / ")}` : ""}</div>
      ${fs.n ? `<button type="button" class="SUP-DEMO" data-SUP-DEMO="${id}">${L(`工厂在用 ${fs.n} 款 ›`, `Factory SKUs (${fs.n}) ›`)}</button>` : ""}</div>
      ${!ok && !ro ? `<span class="acts col">${(ref.altNote ? [ref.code] : opts).map(c => `<button type="button" class="edit" data-conf="${id}|${track}|${esc(c)}">${opts.length > 1 ? L("选定", "Pick") : L("确认", "Confirm")} ${esc(codeLab(sys, c))}</button>`).join("")}</span>` : ""}</div>`;
  };
  const appCard = a => {
    const type = appType(a), track = trackFor(type), miss = type && !typeHasCard(d, type);
    return `<div class="app"><div class="app-h">${type ? `<span class="tag ${type}">${esc(typeL(type))}</span>` : ""}<b>${esc(appMatProc(a))}</b><span class="de">${appDEStd(a) || "—"}</span><span class="seal">${a.sealNo ? L("封样 ", "Seal ") + `<b class=mono>${esc(a.sealNo)}</b>` : L("未封样", "Unsealed")}</span></div>
      ${a.projectNo || a.repSku ? `<div class="small" style="margin-top:4px">${L("项目号", "Proj")} <b class="mono">${esc(a.projectNo || "—")}</b>　${L("代表 SKU", "SKU")} <b class="mono">${esc(a.repSku || "—")}</b></div>` : ""}
      ${a.productDesc ? `<p class="desc">${esc(a.productDesc)}</p>` : ""}
      ${peopleText(a.people) ? `<div class="small muted">${esc(peopleText(a.people))}</div>` : ""}${a.note ? `<div class="small muted">${L("备注：", "Note: ")}${esc(a.note)}</div>` : ""}
      ${miss ? `<div class="small warn-t" style="margin-top:4px">${L("缺卡号；若用于无色库供应商，请在供应商色库中选择「色样确认」。", "No card; suppliers without card libraries can use Colour Sample mode.")}</div>` : ""}
      ${ro ? "" : `<div class="acts" style="justify-content:flex-start;margin-top:8px;flex-wrap:wrap"><button type="button" class="edit" data-apsup="${a.id}" ${d.status === "retired" ? "disabled" : ""}>${L("加入供应商色库", "Add to Supplier")}</button><button type="button" data-aped="${a.id}">${L("编辑", "Edit")}</button><button type="button" class="del" data-apdel="${a.id}">${L("删除", "Delete")}</button></div>`}</div>`;
  };
  const viewHTML = () => {
    const st = mStage(Object.assign({ id }, d)), use = mUsage(id), apps = d.apps;
    const whx = mWebHex(d);
    const smps = typeof samplesForColor === "function" ? samplesForColor(d.hb) : [];
    return `<div class="dh"><h3>${esc(d.hb)} · ${esc(isEn() ? d.nameEn : d.nameZh)} <small class="muted" style="font-weight:400">${esc(isEn() ? d.nameZh : d.nameEn)}</small></h3>${stageTag(st)}<button class="x" data-close>×</button></div>
    <div class="db">
      ${!TRACKS.some(t => d.refs[t]) ? `<div class="bigsw" style="background:${mHex(d)};height:96px"><div class="cardlb"><b>${esc(d.hb)}</b><span class="small muted">${esc(famL(d.family))} · ${L("屏幕仅供参考", "Screen Ref Only")}</span></div></div>` : `<div class="bigsw quad" style="background:${mHex(d)}"><div class="q4big" style="height:106px">${TRACKS.map(tr => { const ref = d.refs[tr], hx = mTrackHex(d, tr); return `<div style="background:${hx || "#F4F2F5"}" class="${hx ? "" : "none"}"><span>${esc(trackSL(tr))}<b>${ref ? esc(trackLabel(ref)) : "—"}</b></span></div>`; }).join("")}</div><div class="cardlb"><b>${esc(d.hb)}</b><span class="small muted">${esc(famL(d.family))} · ${L("屏幕仅供参考，以实体色卡/色样为准", "Screen ref only")}</span></div></div>`}
      <div class="hexbox">
        <span class="sq" style="background:${whx}"></span>
        <div class="grow">
          <div><b class="mono" style="font-size:15px">${esc(whx)}</b> <span class="mono small" style="color:var(--ink2)">${rgbStr(whx)}</span></div>
          <div class="small muted">${d.webHexSource ? esc(d.webHexSource) : L("官方 sRGB 电子色卡", "Official sRGB")}</div>
        </div>
        <div class="row" style="gap:6px;flex:none">
          <button type="button" class="cpb" id="mdCopyHex">${L("复制 HEX", "HEX")}</button>
          <button type="button" class="cpb" id="mdCopyRgb">${L("复制 RGB", "RGB")}</button>
        </div>
      </div>

      <div class="sec" style="margin-top:14px">
        <h4>${L("标准色卡（金属 / 塑料光面 / 塑料哑面 / 布料）", "Standard Card Decks")}</h4>
        ${TRACKS.map(trackView).join("")}
      </div>

      <details class="dr-fold">
        <summary><span>${L("应用记录与色样确认", "Applications & Samples")} <span class="muted small" style="font-weight:400">(${apps.length} ${L("条应用", "apps")} · ${smps.length} ${L("条色样", "samples")})</span></span></summary>
        <div class="dr-in">
          <div class="row" style="margin-bottom:6px"><b class="small">${L("应用记录", "Applications")}</b><span class="sp"></span>${ro ? "" : `<button class="btn sm" type="button" id="apNew">${L("＋ 新增应用", "+ Add App")}</button>`}</div>
          ${apps.length ? apps.map(appCard).join("") : `<p class="muted small" style="margin:0 0 10px">${L("暂无应用记录。", "None yet.")}</p>`}
          <div class="row" style="margin:10px 0 4px"><b class="small">${L("无色库寄色样记录", "Physical Samples")}</b><span class="sp"></span>${ro ? "" : `<button class="btn sm" type="button" id="mdNewSmp">${L("＋ 发起寄色样", "+ Request Sample")}</button>`}</div>
          ${smps.length ? smps.slice(0, 8).map(s => `<div class="trow" style="padding:5px 0"><b class="mono">${esc(s.supplierCode)}</b><span class="tmeta">${sampleStageTag(s.status)} ${s.sampleNo ? `<b class="mono" style="color:var(--green)">${esc(s.sampleNo)}</b>` : esc(s.reportedCode || "")}</span><span class="acts"><button type="button" data-mdsmp="${s.id}">${L("详情", "Detail")}</button></span></div>`).join("") + (smps.length > 8 ? `<div class="small muted">${L(`另有 ${smps.length - 8} 条，见「色样确认」`, `${smps.length - 8} more in Samples`)}</div>` : "") : `<p class="muted small" style="margin:0">${L("暂无色样记录。", "None yet.")}</p>`}
        </div>
      </details>

      <details class="dr-fold">
        <summary><span>${L("关联供应商", "Linked Suppliers")} <span class="muted small" style="font-weight:400">(${use.length} ${L("家", "factories")})</span></span></summary>
        <div class="dr-in">
          ${use.length ? `<div class="sup-pills">${use.map(u => `<a href="#" data-sup="${u.id}" title="${esc(u.name || "")}">${esc(u.code)}</a>`).join("")}</div>` : `<span class="muted small">${L("尚未添加到任何供应商色库", "Not used in any supplier library yet")}</span>`}
        </div>
      </details>

      <details class="dr-fold">
        <summary><span>${L("命名规范与修改历史", "Naming V1.0 & History")} <span class="muted small" style="font-weight:400">(${(d.history || []).length})</span></span></summary>
        <div class="dr-in">
          ${NM ? namingBlockHTML(d.hb) : ""}
          ${d.note ? `<p class="small pre" style="margin:8px 0"><b>${L("备注：", "Note: ")}</b>${esc(d.note)}</p>` : ""}
          <div style="margin-top:8px">${histHTML(d.history, histAll)}</div>
        </div>
      </details>
    </div>
    <div class="df">${ro ? "" : `<button class="btn" type="button" id="mdEdit">${L("编辑信息", "Edit")}</button><span class="sp"></span><button class="btn pri" type="button" id="mdToSup" ${d.status === "retired" ? "disabled" : ""}>${L("加入供应商色库", "Add to Supplier")}</button>`}</div>`;
  };
  const trackEdit = track => {
    const sys = trackSys(track), ref = d.refs[track];
    const title = trackTL(track);
    if (!ref) return `<div class="sec"><h4>${esc(title)}</h4><div class="row"><span class="muted">${L("还没有卡号", "No card")}</span><button class="btn sm" type="button" data-tadd2="${track}">${L("＋ 从参考库添加", "+ Pick Card")}</button></div></div>`;
    const r = refGet(sys, ref.code);
    return `<div class="sec"><h4>${esc(title)}</h4>
      <div class="row" style="align-items:stretch"><span class="sq lg" style="background:${r ? r.hex : "#ccc"}"></span><div style="flex:1;min-width:0"><b class="mono">${esc(trackLabel(ref))}</b> <span class="tag ${ref.status === "confirmed" ? "ok" : "cand"}">${ref.status === "confirmed" ? L("已确认", "Confirmed") : L("待确认", "Pending QA")}</span><br><span class="small">${esc(refName(r))}</span></div></div>
      ${(ref.alt || []).length ? `<div class="rule">${ref.altNote ? esc(ref.altNote) : L("另一个候选", "Alt")}: ${ref.alt.map(a => `<span class="refp" style="margin:2px 4px 2px 0">${esc(codeLab(sys, a))}</span><button class="btn sm ghost" type="button" data-use="${track}:${a}">${L("改用此号", "Use This")}</button>`).join("")}</div>` : ""}
      <div class="row" style="margin-top:8px">${ref.status === "confirmed" ? `<button class="btn sm" type="button" data-tun="${track}">${L("改回待确认", "Mark Pending")}</button>` : ""}<button class="btn sm" type="button" data-tchg="${track}">${L("更换卡号", "Change")}</button><button class="btn sm danger" type="button" data-tdel="${track}">${L("移除", "Remove")}</button></div>
    </div>`;
  };
  const editHTML = () => {
    const whx = mWebHex(d);
    return `<div class="dh"><h3>${L("编辑基本信息", "Edit Info")} · ${esc(d.hb)}</h3><button class="x" data-close>×</button></div>
    <div class="db">
      <div class="form">
        <div><label>${L("中文名", "Chinese Name")}</label><input class="f" id="mdZh" value="${esc(d.nameZh)}"></div>
        <div><label>${L("英文名", "English Name")}</label><input class="f" id="mdEn" value="${esc(d.nameEn)}"></div>
        <div><label>${L("色系", "Family")}</label><select class="f" id="mdFam">${FAMILIES.map(f => `<option value="${f.id}" ${f.id === d.family ? "selected" : ""}>${esc(f.zh)} ${esc(f.en)}</option>`).join("")}</select></div>
        <div><label>${L("入库状态", "Status")}</label><select class="f" id="mdSt">${Object.entries(MASTER_STATUS).map(([k]) => `<option value="${k}" ${k === d.status ? "selected" : ""}>${esc(masterStL(k))}</option>`).join("")}</select></div>
        <div class="full"><label>${L("Web HEX（内容组 / 网页开发固定色值，建议与主色卡官方 sRGB 一致）", "Web HEX (Fixed for Content/Web Dev; recommended to sync official sRGB)")}</label>
          <div class="row" style="flex-wrap:nowrap"><input type="color" id="mdWebHexPick" value="${esc(whx)}" style="width:46px;height:36px;padding:2px;border:1px solid var(--line);border-radius:8px;background:#fff"><input class="f mono" id="mdWebHex" value="${esc(whx)}" placeholder="#373F43" style="flex:1"><button type="button" class="btn sm" id="mdSyncOfficialHex">${L("同步主卡官方 sRGB", "Sync Official sRGB")}</button></div>
        </div>
      </div>
      <div class="rule">${L("“已封样”“已下发”由系统根据封样号和供应商色库自动判断，不用手动选。", "Sealed and Issued statuses are computed automatically.")}</div>
      ${TRACKS.map(trackEdit).join("")}
      <div class="sec"><h4>${L("备注", "Notes")}</h4><textarea class="f" id="mdNote" rows="3">${esc(d.note || "")}</textarea></div>
    </div>
    <div class="df"><button class="btn danger" type="button" id="mdDel">${L("删除颜色", "Delete")}</button><span class="sp"></span><button class="btn" type="button" id="mdCancel">${L("取消", "Cancel")}</button><button class="btn pri" type="button" id="mdSave">${L("保存", "Save")}</button></div>`;
  };

  const paint = () => openDrawer(mode === "view" ? viewHTML() : editHTML(), el => {
    el.dataset.mid = id;
    el.dataset.smpid = "";
    if (mode === "view") {
      if ($("#mdCopyHex", el)) $("#mdCopyHex", el).onclick = () => copyText(mWebHex(d));
      if ($("#mdCopyRgb", el)) $("#mdCopyRgb", el).onclick = () => copyText(rgbStr(mWebHex(d)));
      if ($("#mdHistAll", el)) $("#mdHistAll", el).onclick = () => { histAll = true; paint(); };
      $$("[data-sup]", el).forEach(a => a.onclick = e => { e.preventDefault(); closeDrawer(); state.supId = a.dataset.sup; go("sup", { link: true }); });
      $$("[data-SUP-DEMO]", el).forEach(b => b.onclick = e => { e.stopPropagation(); openFty(b.dataset.SUP-DEMO); });
      $$(".trk[data-SUP-DEMO]", el).forEach(t => t.onclick = e => { if (e.target.closest("button,a,input,select")) return; openFty(t.dataset.SUP-DEMO); });
      $$("[data-mdsmp]", el).forEach(b => b.onclick = () => openSampleDetail(b.dataset.mdsmp));
      if (typeof bindMasterCollectionBlock === "function") bindMasterCollectionBlock(el, id);
      if (ro) return;
      if ($("#mdNewSmp", el)) $("#mdNewSmp", el).onclick = () => openNewSampleModal({ masterId: id });
      $$("[data-conf]", el).forEach(b => b.onclick = () => { const [mid, t, c] = b.dataset.conf.split("|"); confirmCard(mid, t, c); });
      $$("[data-tadd]", el).forEach(b => b.onclick = () => attachCardNow(id, b.dataset.tadd));
      if ($("#apNew", el)) $("#apNew", el).onclick = () => openAppEditor(id, null);
      $$("[data-aped]", el).forEach(b => b.onclick = () => openAppEditor(id, b.dataset.aped));
      $$("[data-apdel]", el).forEach(b => b.onclick = async () => {
        const a = d.apps.find(x => x.id === b.dataset.apdel); if (!a) return;
        if (!(await confirmBox(L(`删除这条应用记录？<br><b>${esc(appBrief(a))}</b>`, `Delete record?<br><b>${esc(appBrief(a))}</b>`), L("删除", "Delete")))) return;
        const nd = normalizeApps(clone(state.master[id])); nd.apps = nd.apps.filter(x => x.id !== a.id);
        withHistory(nd, histEntry(L("删除应用记录", "Delete App"), appBrief(a))); await saveMasterNow(id, nd); toast(L("已删除", "Deleted"));
      });
      $$("[data-apsup]", el).forEach(b => b.onclick = () => { closeDrawer(); chooseSupplierFor(id, b.dataset.apsup); });
      $("#mdEdit", el).onclick = () => { reset(); mode = "edit"; paint(); };
      $("#mdToSup", el).onclick = () => { closeDrawer(); chooseSupplierFor(id); };
      return;
    }
    const pk = $("#mdWebHexPick", el), hx = $("#mdWebHex", el);
    if (pk && hx) {
      pk.oninput = () => { hx.value = pk.value.toUpperCase(); };
      hx.oninput = () => { const v = hx.value.trim(); if (/^#[0-9A-Fa-f]{6}$/.test(v)) pk.value = v; };
    }
    if ($("#mdSyncOfficialHex", el)) $("#mdSyncOfficialHex", el).onclick = () => {
      let mainR = null, mainSys = null;
      for (const onlyConf of [true, false]) {
        for (const tr of TRACKS) {
          const rf = d.refs && d.refs[tr];
          if (!rf || (onlyConf && rf.status !== "confirmed")) continue;
          const r = refGet(trackSys(tr), rf.code);
          if (r) { mainR = r; mainSys = trackSys(tr); break; }
        }
        if (mainR) break;
      }
      if (!mainR) { toast(L("当前没有挂接标准色卡，无法同步", "No standard card attached yet")); return; }
      const h = mainR.hex.toUpperCase();
      hx.value = h; pk.value = h;
      d.webHex = h; d.hex = h;
      d.webHexSource = `${refLabel(mainR)} · ${officialSrcL(mainSys)}`;
      toast(`${L("已同步官方 sRGB：", "Synced official sRGB: ")}${h} (${d.webHexSource})`);
    };
    const grab = () => {
      d.nameZh = $("#mdZh", el).value.trim(); d.nameEn = $("#mdEn", el).value.trim();
      d.family = $("#mdFam", el).value; d.status = $("#mdSt", el).value; d.note = $("#mdNote", el).value;
      if (hx) { const v = hx.value.trim().toUpperCase(); d.webHex = v.startsWith("#") ? v : "#" + v; d.hex = d.webHex; }
    };
    $$("[data-tadd2],[data-tchg]", el).forEach(b => b.onclick = async () => {
      grab(); const track = b.dataset.tadd2 || b.dataset.tchg, sys = trackSys(track);
      const r = await pickRef(sys, ""); if (!r) return;
      const old = d.refs[track];
      d.refs[track] = { system: TRACK_STORE[track], code: r.code, status: "candidate", alt: old && old.code !== r.code ? [old.code] : [], source: L("手动选择 ", "Manual pick ") + today() };
      paint();
    });
    $$("[data-tun]", el).forEach(b => b.onclick = () => { grab(); d.refs[b.dataset.tun].status = "candidate"; paint(); });
    $$("[data-tdel]", el).forEach(b => b.onclick = () => { grab(); d.refs[b.dataset.tdel] = null; paint(); });
    $$("[data-use]", el).forEach(b => b.onclick = () => { grab(); const [track, code] = b.dataset.use.split(":"); const t = d.refs[track]; t.alt = [t.code].concat(t.alt || []).filter(x => x !== code); t.code = code; delete t.altNote; paint(); });
    $("#mdCancel", el).onclick = () => { reset(); mode = "view"; paint(); };
    $("#mdSave", el).onclick = async () => {
      grab();
      if (!d.nameZh || !d.nameEn) { toast(L("中文名和英文名不能为空", "Chinese and English names are required")); return; }
      if (!/^#[0-9A-F]{6}$/.test(d.webHex || "")) { toast(L("Web HEX 格式须为 #RRGGBB", "Web HEX must be #RRGGBB")); return; }
      if (!TRACKS.some(tr => d.refs[tr])) d.status = d.status === "retired" ? "retired" : "candidate";
      for (const tr of TRACKS) { const t = d.refs[tr]; if (t && !refGet(trackSys(tr), t.code)) { toast(L("卡号 " + t.code + " 不在参考库色卡内", "Card " + t.code + " not in reference catalog")); return; } }
      if (d.status === "approved" && !TRACKS.some(t => d.refs[t] && d.refs[t].status === "confirmed")) { toast(L("改为“已入库”前，至少要有一个已确认的卡号", "At least one confirmed card is required before setting Approved")); return; }
      const changes = diffMaster(state.master[id], d);
      if (!changes.length) { toast(L("没有修改", "No changes")); mode = "view"; paint(); return; }
      withHistory(d, histEntry(L("修改", "Edit"), changes.join("；")));
      mode = "view"; await saveMasterNow(id, d); toast(L("已保存 ", "Saved ") + d.hb);
    };
    $("#mdDel", el).onclick = async () => {
      const use = mUsage(id);
      if (use.length) { toast(L("该颜色正被 " + use.map(u => u.code).join("、") + " 使用，请先从供应商色库移除", "Used by suppliers: " + use.map(u => u.code).join(", "))); return; }
      if (!(await confirmBox(L(`确定从内部标准色库删除 <b>${esc(d.hb)} ${esc(d.nameZh)}</b>？`, `Delete <b>${esc(d.hb)} ${esc(d.nameEn)}</b> from Master Library?`), L("删除", "Delete")))) return;
      await dbDel("master", id); delete state.master[id]; closeDrawer(); render(); toast(L("已删除", "Deleted"));
    };
  });
  paint();
  if (prevTop) { const db = $("#drawer .db"); if (db) db.scrollTop = prevTop; }
}
