/* ===== 04 supplier colour libraries (供应商色库 · 双语 · 支持无色库寄色样标准) ===== */
const STD = () => state.standards || window.__HB5_DEFAULT_STD__;
const stdType = t => (STD().types || {})[t];
const optLabel = (arr, k) => ((arr || []).find(x => x[0] === k) || [k, k])[1];
const stdSigned = t => { const s = stdType(t); return !!(s && s.signed && s.signed.by && s.signed.date); };
function suggestDE(type, proc, fin, gloss) {
  const t = stdType(type); if (!t) return { v: null, parts: [] };
  const pa = ((t.processes || []).find(p => p[0] === proc) || [])[2] || 0;
  const fa = ((t.finishes || []).find(p => p[0] === fin) || [])[2] || 0;
  const g = (t.gloss || []).find(x => x.k === gloss); const ga = g ? (g.add || 0) : 0;
  const v = Math.max(0.3, Math.round((+t.deBase + +pa + +fa + +ga) * 10) / 10);
  const parts = [`${L("基础", "Base")} ${t.deBase}`]; if (pa) parts.push(`${L("工艺", "Proc")} +${pa}`); if (fa) parts.push(`${L("表面", "Finish")} +${fa}`); if (ga) parts.push(`${L("光泽", "Gloss")} +${ga}`);
  return { v, parts };
}
const supList = () => Object.entries(state.suppliers).map(([id, s]) => Object.assign({ id }, s)).sort((a, b) => String(a.code).localeCompare(String(b.code), "en", { numeric: true }));
const supStatusKey = s => (s && s.surveyStatus && SUP_STATUS_MAP[s.surveyStatus]) ? s.surveyStatus : (s && s.demo ? "demo" : "pilot");
const itemsSorted = s => SUP_TYPES.flatMap(t => (s.items || []).filter(i => (i.type || "tbd") === t).sort((a, b) => (a.order || 0) - (b.order || 0)));

function itemCard(it) {
  const m = (it.masterId && state.master[it.masterId]) || { hb: it.hb || "?", nameZh: it.nameZh || "", nameEn: it.nameEn || "", webHex: "#CCCCCC" };
  const isTbd = !it.type || it.type === "tbd";
  const track = isTbd ? "textile" : trackFor(it.type, it);
  if (it.basis === "sample") {
    const smp = it.sampleId && state.samples ? state.samples[it.sampleId] : null;
    const sampleNo = (smp && smp.sampleNo) || it.sampleNo || "";
    const sampleStatus = (smp && smp.status) || it.sampleStatus || "need_sample";
    const matchedCard = smp && smp.matchedCard ? smp.matchedCard : null;
    const digitalCard = smp && smp.digitalCard ? smp.digitalCard : null;
    const copies = smp && smp.copies ? smp.copies : null;
    return {
      m, card: null, r: null, changed: false, isSample: true, isSpecial: false, isPending: false,
      outOf49: !!it.outOf49, crossSystem: false, nearestExpected: null, notInCatalog: false,
      sampleId: it.sampleId || "", sampleNo, sampleStatus, matchedCard, digitalCard, copies,
      confirmed: sampleStatus === "approved",
      hex: (digitalCard && digitalCard.hex) || (matchedCard && matchedCard.hex) || mWebHex(m), track
    };
  }
  if (it.basis === "special") {
    return {
      m, card: null, r: null, changed: false, isSample: false, isSpecial: true, isPending: false,
      outOf49: !!it.outOf49, specialType: it.specialType || "raw_finish",
      confirmed: false, hex: mWebHex(m), track
    };
  }
  if (it.basis === "pending" || isTbd) {
    return {
      m, card: null, r: null, changed: false, isSample: false, isSpecial: false, isPending: true,
      outOf49: !!it.outOf49, pendingReason: it.pendingReason || "awaiting_reply",
      confirmed: false, hex: mWebHex(m), track
    };
  }
  const cur = m.refs && !isTbd ? m.refs[track] : null;
  const card = it.card || (cur ? { system: cur.system, code: cur.code, status: cur.status } : null);
  const r = card ? refGet(card.system, card.code) : null;
  const changed = !!(it.card && cur && cur.code !== it.card.code);
  const curStatus = cur && cur.code === (card && card.code) ? cur.status : (card && card.status);
  return {
    m, card, r, changed, isSample: false, isSpecial: false, isPending: false,
    crossSystem: !!it.crossSystem, nearestExpected: it.nearestExpected || null, notInCatalog: !!it.notInCatalog, outOf49: !!it.outOf49,
    confirmed: curStatus === "confirmed", hex: r ? r.hex : mWebHex(m), track
  };
}
function itemSpec(it) {
  if (!it.type || it.type === "tbd") return { mat: "—", proc: "—", fin: "—", gloss: "—", de: "—", light: "—" };
  const t = stdType(it.type) || {};
  return {
    mat: it.material ? (optLabelL(it.type, "materials", it.material, optLabel(t.materials, it.material)) || "—") : "—",
    proc: it.process ? (optLabelL(it.type, "processes", it.process, optLabel(t.processes, it.process)) || "—") : "—",
    fin: it.finish ? (optLabelL(it.type, "finishes", it.finish, optLabel(t.finishes, it.finish)) || "—") : "—",
    gloss: it.type === "textile" ? L("不适用", "N/A") : (it.glossGU != null ? `${it.glossGU} GU ± ${it.glossTol}` : "—"),
    de: it.deltaE != null && it.deltaE !== "" ? `ΔE00 ≤ ${Number(it.deltaE).toFixed(1)}` : ((x => x && x.v ? `ΔE00 ≤ ${x.v}` : "—")(it.type && stdType(it.type) ? suggestDE(it.type, it.process || "", it.finish || "", it.gloss || "") : null)),
    light: (it.light || []).join(" / ") || "—"
  };
}

function drawSup(v) {
  if (state.supId && !state.suppliers[state.supId]) state.supId = null;
  if (state.supId) return drawSupDetail(v, state.supId);
  const all = supList();
  const flt = state.supFilter || "all", q = (state.supQ || "").trim().toLowerCase();
  const cnts = {
    all: all.length,
    replied_codes: all.filter(s => supStatusKey(s) === "replied_codes").length,
    replied_no_card: all.filter(s => supStatusKey(s) === "replied_no_card").length,
    awaiting_reply: all.filter(s => supStatusKey(s) === "awaiting_reply").length,
    other: all.filter(s => ["pilot", "demo"].includes(supStatusKey(s))).length
  };
  const list = all.filter(s => {
    const sk = supStatusKey(s);
    if (flt === "other") { if (!["pilot", "demo"].includes(sk)) return false; }
    else if (flt !== "all" && sk !== flt) return false;
    if (!q) return true;
    return [s.code, s.name, s.buyer || "", (s.categories || []).join(" "), (s.complianceSummary || []).join(" "), s.note || ""].join(" ").toLowerCase().includes(q);
  });
  const tabs = [
    ["all", L("全部", "All"), cnts.all],
    ["replied_codes", L("已报色号", "Replied Codes"), cnts.replied_codes],
    ["replied_no_card", L("需寄色样/拆分", "Sample / Breakdown"), cnts.replied_no_card],
    ["awaiting_reply", L("待回传", "Awaiting"), cnts.awaiting_reply],
    ["other", L("试点色库", "Pilot"), cnts.other]
  ];
  v.innerHTML = `
  <div class="row" style="margin-bottom:10px"><div><p class="h2">${L("供应商色库", "Supplier Colour Libraries")}</p><p class="sub">${L("已同步 12/09 采购收集全部有效工厂与试点工厂共 " + all.length + " 家：可直接查看工厂报号与配合度，并导出单厂或批量双语 PPT 与 Excel。", "Includes all active 12/09 survey & pilot factories (" + all.length + " total): review factory codes, compliance & export single or batch bilingual PPT/Excel.")}</p></div>
    <span class="sp"></span>
    <button type="button" class="btn" id="supGoStd">${L("检验标准（金属/塑料/布料）", "Inspection Standards")}</button>
    ${list.length ? `<button type="button" class="btn pri" id="supBatchPpt">${L(`批量导出当前 ${list.length} 家 PPT (ZIP)`, `Batch Export ${list.length} PPTs (ZIP)`)}</button>` : ""}
  </div>
  <div class="sup-bar">
    <div class="seg" id="supSeg">${tabs.map(([k, lb, c]) => `<button type="button" data-sf="${k}" class="${flt === k ? "on" : ""}">${esc(lb)}<small>${c}</small></button>`).join("")}</div>
    ${searchBox("supQ", L("搜工厂号、采购、材质、配合度…", "Search code, buyer, material, feedback…"), state.supQ)}
  </div>
  <div class="sgrid">
    ${list.map(s => {
      const its = itemsSorted(s);
      const cnt = SUP_TYPES.map(t => [t, its.filter(i => (i.type || "tbd") === t).length]).filter(x => x[1]);
      const smpN = typeof samplesForSupplier === "function" ? samplesForSupplier(s.code).length : 0;
      const sk = supStatusKey(s), sm = SUP_STATUS_MAP[sk] || { cls: "gray" };
      const stStats = s.surveyStats || {};
      return `<button type="button" class="sc" data-sid="${s.id}"><span class="row"><span class="code">${esc(s.code)}</span><span class="tag ${sm.cls}">${esc(supStL(sk))}</span>${smpN ? `<span class="tag cand">${L("色样 " + smpN, smpN + " samples")}</span>` : ""}${stStats.crossSystem ? `<span class="tag cross">${L("跨体系 " + stStats.crossSystem, "Cross " + stStats.crossSystem)}</span>` : ""}<span class="sp"></span><span class="muted small">v${s.version || 0}</span></span>
      <span class="row" style="gap:6px"><b style="font-weight:600">${esc(s.name || "")}</b>${s.buyer ? `<span class="muted small">· ${esc(s.buyer)}</span>` : ""}</span>
      <span class="strip">${its.slice(0, 16).map(i => { const c = itemCard(i); return `<i style="background:${c.hex || "#ddd"}"></i>`; }).join("") || '<i style="background:var(--line2)"></i>'}</span>
      <span class="row small">${cnt.map(([t, n]) => `<span class="tag ${t}">${esc(typeL(t))} ${n}</span>`).join("") || `<span class="muted">${L("还没有颜色", "No colours yet")}</span>`}<span class="sp"></span><span class="muted">${L("共", "Total")} ${its.length}</span></span>
      <span class="muted small">${esc((s.categories || []).join(" · "))}</span></button>`;
    }).join("")}
    ${state.ro ? "" : `<button type="button" class="sc new" id="supNew">${L("＋ 新建供应商色库", "+ New Supplier Library")}</button>`}
  </div>`;
  $$("#supSeg [data-sf]", v).forEach(b => b.onclick = () => { state.supFilter = b.dataset.sf; render(); });
  bindSearch($("#supQ", v), val => { if (val === state.supQ) return; const pos = $("#supQ").selectionStart; state.supQ = val; draw(); refocus("#supQ", pos); });
  $$(".sc[data-sid]", v).forEach(b => b.onclick = () => { state.supId = b.dataset.sid; render(); });
  if ($("#supNew", v)) $("#supNew", v).onclick = () => newSupplier();
  if ($("#supGoStd", v)) $("#supGoStd", v).onclick = () => go("std", { link: true });
  if ($("#supBatchPpt", v)) $("#supBatchPpt", v).onclick = () => exportBatchSupplierPPTs(list.map(x => x.id));
}
async function newSupplier(fromId) {
  const src = fromId ? state.suppliers[fromId] : null;
  const vals = await promptBox(src ? L(`复制 ${src.code} 为新供应商色库`, `Duplicate ${src.code}`) : L("新建供应商色库", "New Supplier Library"), [
    { label: L("供应商代码", "Supplier Code"), ph: "1505 / SUP-DEMO" },
    { label: L("供应商名称", "Supplier Name"), ph: L("例如 某某金属制品有限公司", "Company Name") },
    { label: L("主营品类（用 、 分隔）", "Main Categories (comma/、 separated)"), ph: L("金属家具、户外布料", "Metal furniture, outdoor fabric"), full: true },
    { label: L("对接人 / 联系方式", "Contact"), ph: L("选填", "Optional"), full: true }
  ], L("创建", "Create"));
  if (!vals) return;
  const [code, name, cats, contact] = vals;
  if (!code) { toast(L("请填写供应商代码", "Supplier code is required")); return; }
  if (supList().some(s => s.code === code)) { toast(L("代码 " + code + " 已存在", "Code " + code + " already exists")); return; }
  const id = "sup-" + code.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Math.random().toString(36).slice(2, 5);
  const doc = { code, name, demo: false, categories: cats ? cats.split(/[、,，;；]/).map(x => x.trim()).filter(Boolean) : [], contact, note: src ? L(`由 ${src.code} 复制（${today()}）`, `Copied from ${src.code} (${today()})`) : "", items: src ? clone(src.items || []).map(i => Object.assign(i, { id: uidOf("i"), updatedAt: nowISO() })) : [], version: 0, createdAt: nowISO(), updatedAt: nowISO() };
  await dbSet("suppliers", id, doc); state.suppliers[id] = doc; state.supId = id; toast(L("已创建供应商色库 ", "Created supplier ") + code); render();
  return id;
}
function drawSupDetail(v, sid) {
  const s = state.suppliers[sid]; const its = itemsSorted(s);
  const byType = SUP_TYPES.map(t => [t, its.filter(i => (i.type || "tbd") === t)]).filter(x => x[1].length);
  const stCount = k => its.filter(i => i.status === k).length;
  const unsigned = byType.filter(([t]) => t !== "tbd" && !stdSigned(t)).map(([t]) => typeL(t));
  const supSmps = typeof samplesForSupplier === "function" ? samplesForSupplier(s.code) : [];
  const sk = supStatusKey(s), sm = SUP_STATUS_MAP[sk] || { cls: "gray" };
  const ro = state.ro;
  v.innerHTML = `
  <div style="margin-bottom:10px"><a href="#" id="supBack">${L("← 全部供应商", "← All Suppliers")}</a></div>
  <div class="card shead">
    <div><div class="code">${esc(s.code)}</div><div class="muted small" style="margin-top:6px">v${s.version || 0} · ${esc(String(s.updatedAt || "").slice(0, 10))}</div></div>
    <div style="flex:1;min-width:0"><div class="row"><b style="font-size:17px">${esc(s.name || "")}</b><span class="tag ${sm.cls}">${esc(supStL(sk))}</span>${s.buyer ? `<span class="tag gray">${L("采购：", "Buyer: ")}${esc(s.buyer)}</span>` : ""}</div>
      <div class="small" style="margin-top:4px">${(s.categories || []).map(c => `<span class="tag gray" style="margin-right:4px">${esc(c)}</span>`).join("")}${s.contact ? `<span class="muted"> · ${esc(s.contact)}</span>` : ""}</div>
      ${s.note ? `<p class="sub" style="margin-top:6px">${esc(s.note)}</p>` : ""}
      <div class="row small" style="margin-top:8px">${byType.map(([t, a]) => `<span class="tag ${t}">${esc(typeL(t))} ${a.length}</span>`).join("")}<span class="muted">${L("共", "Total")} ${its.length}${[["draft", itemStL("draft")], ["review", itemStL("review")], ["confirmed", itemStL("confirmed")]].filter(([k]) => stCount(k)).map(([k, l]) => ` · ${l} ${stCount(k)}`).join("")}</span>${supSmps.length ? ` · <a href="#" id="supGoSmps">${L("色样确认记录", "Sample Records")} (${supSmps.length})</a>` : ""}</div>
    </div>
    ${ro ? "" : `<button class="btn sm" type="button" id="supEdit">${L("编辑信息", "Edit Info")}</button>`}
  </div>
  ${s.complianceSummary && s.complianceSummary.length ? `<div class="notice" style="margin:10px 0"><span><b>${L("12/09 工厂配合度反馈：", "12/09 Factory Compliance Feedback: ")}</b>${esc(s.complianceSummary.join("；"))}</span></div>` : ""}
  ${s.transferredNotes && s.transferredNotes.length ? `<div class="notice warn" style="margin:10px 0"><span><b>${L("已转单不录入色卡：", "Transferred SKUs (Excluded from Card List): ")}</b>${esc(s.transferredNotes.join("；"))}</span></div>` : ""}
  <div class="notice brand" style="margin:10px 0"><span><b>${L("PPT 归档与执行规范（一式三份）：", "Factory PPT Distribution (3 Copies): ")}</b>${L("确认订单全部颜色并导出本工厂 PPT 后，请留存三份——<b>① 采购留存 · ② 系统/公共盘留档 · ③ 交付供应商严格执行</b>。无色卡颜色工厂端仅按封存实物色样操作（色样一式三份：存档 / 采购QA / 工厂）。", "Keep every exported Factory PPT in 3 copies: ① Purchasing · ② System/Shared Drive · ③ Supplier (binding standard). No-card items follow physical swatch (3 copies: Archive / Pur+QA / Factory).")}</span></div>
  <div class="row" style="margin:14px 0 4px">
    ${ro ? "" : `<button class="btn pri" type="button" id="itAdd">${L("＋ 添加颜色", "+ Add Colour")}</button><button class="btn" type="button" id="itBatch">${L("批量添加", "Batch Add")}</button><button class="btn" type="button" id="supNewSmp">${L("＋ 发起寄色样", "+ Request Sample")}</button>`}
    <span class="sp"></span>
    ${ro ? "" : `<button class="btn" type="button" id="verSave">${L("保存版本", "Save Version")}</button>`}
    <button class="btn" type="button" id="verList">${L("版本记录", "Versions")}</button>
    <button class="btn" type="button" id="supXlsx">${L("导出 Excel", "Export Excel")}</button>
    <button class="btn pri" type="button" id="supPpt">${L("导出 PPT 色卡", "Export PPT Deck")}</button>
    ${ro ? "" : `<button class="btn" type="button" id="supCopy">${L("复制为新供应商", "Duplicate")}</button><button class="btn danger" type="button" id="supDel">${L("删除", "Delete")}</button>`}
  </div>
  ${unsigned.length ? `<div class="notice" style="margin:10px 0">${esc(unsigned.join("、"))} ${L("的检验标准还是<b>草案</b>（QA 未签字）。", "inspection standards are still Draft.")}</div>` : ""}
  ${its.length ? byType.map(([t, arr]) => {
    const sd = t !== "tbd" ? (stdType(t) || {}) : null;
    const basisHdr = sd ? `${L("依据：", "Card: ")}${esc(stdFieldL(t, "basis", sd.basis || ""))}` : L("尚未明确材质，等待 12/14 采购回传", "Material TBD · awaiting 12/14 reply");
    return `<div class="card typesec"><div class="th"><span class="ic ${t}">${typeIcL(t)}</span><b>${esc(typeL(t))}</b><span class="muted small">${basisHdr}</span><span class="sp"></span><span class="muted small">${arr.length} ${L("色", "colours")}</span></div>
    <div style="overflow:auto"><table class="t"><tr><th style="width:44px"></th><th>${L("公司颜色", "Colour")}</th><th>${L("标准依据（色卡 / 确认色样）", "Standard Basis (Card / Sample)")}</th><th class="hide-m">${L("材质 · 工艺 · 表面", "Material · Process · Finish")}</th><th>${L("光泽 60°", "Gloss 60°")}</th><th>${L("色差", "ΔE")}</th><th class="hide-m">${L("光源", "Light")}</th><th class="hide-m">${L("适用产品", "Products")}</th><th class="hide-m">${L("封样号", "Seal No.")}</th><th>${L("状态", "Status")}</th><th></th></tr>
    ${arr.map((it, idx) => {
      const c = itemCard(it), sp = itemSpec(it), st = ITEM_STATUS[it.status] || ITEM_STATUS.draft;
      let basisCell = "";
      if (c.isSample) {
        basisCell = `<span class="tag ${c.confirmed ? "ok" : "cand"}">${L("实物色样标准", "Physical Sample Std")}</span><br><b class="mono">${esc(c.sampleNo || L("待采购办确认", "Pending Purchasing"))}</b>${c.matchedCard ? `<div class="small">${L("内部卡号：", "Internal: ")}<b class="mono">${esc(c.matchedCard.label)}</b></div>` : ""}${c.digitalCard ? `<div class="small"><span class="rgbpill">${L("电子色卡 ", "Digital ")}${esc(c.digitalCard.hex)}</span></div>` : ""}<br>${sampleStageTag(c.sampleStatus)}`;
      } else if (c.isSpecial) {
        basisCell = `<span class="tag special">${c.specialType === "tie_dye" ? L("扎染工艺", "Tie-Dye") : L("镀锌原色", "Raw Galvanised")}</span><br><span class="muted small">${L("按实物工艺确认", "Physical Finish Review")}</span>`;
      } else if (c.isPending) {
        basisCell = `<span class="tag gray">${c.pendingReason === "needs_fabric_breakdown" ? L("待按布料拆分", "Needs Breakdown") : L("待工厂回传", "Awaiting Reply")}</span>`;
      } else {
        const nearTxt = c.crossSystem && c.nearestExpected ? `<div class="muted small" style="margin-top:2px">${L("就近参考：", "Near: ")}${esc(c.nearestExpected.sys + " " + c.nearestExpected.code)} (ΔE ${c.nearestExpected.dE})</div>` : "";
        basisCell = `<span class="mono">${esc(c.card ? trackLabel(c.card) : "—")}</span>${c.crossSystem ? ` <span class="tag cross">${L("跨体系", "Cross-Sys")}</span>` : ""}${c.notInCatalog ? `<br><span class="tag warn">${L("目录未收录", "Not in Catalog")}</span>` : ""}${c.confirmed ? "" : `<br><span class="tag cand">${L("卡号待确认", "Card Pending")}</span>`}${c.changed ? `<br><span class="tag warn">${L("内部标准色库已换号", "Master Changed")}</span>` : ""}${nearTxt}`;
      }
      return `<tr><td><span class="sq lg" style="background:${c.hex || "#ddd"}"></span></td>
      <td><b class="mono">${esc(c.m.hb || it.hb || "?")}</b>${c.outOf49 ? ` <span class="tag warn">${L("49外", "Out-of-49")}</span>` : ""}<br>${esc(isEn() ? (c.m.nameEn || it.nameEn || "") : (c.m.nameZh || it.nameZh || ""))} <span class="muted">${esc(isEn() ? (c.m.nameZh || it.nameZh || "") : (c.m.nameEn || it.nameEn || ""))}</span>${it.facCard ? `<div class="muted small" style="margin-top:2px">${L("工厂：", "Factory: ")}${esc(it.facCard)}</div>` : ""}${it.canComplyRaw ? `<div class="muted small" style="margin-top:2px">${L("配合度：", "Comply: ")}${esc(it.canComplyRaw)}</div>` : ""}</td>
      <td>${basisCell}</td>
      <td class="hide-m small">${esc(sp.mat)} · ${esc(sp.proc)} · ${esc(sp.fin)}</td>
      <td class="mono small">${esc(sp.gloss)}</td>
      <td class="mono small">${esc(sp.de)}${t !== "tbd" && stdSigned(t) ? "" : `<br><span class="muted">${L("草案", "Draft")}</span>`}</td>
      <td class="hide-m small">${esc(sp.light)}</td>
      <td class="hide-m small">${esc(it.products || "—")}${it.sku ? `<div class="muted" style="margin-top:2px">SKU ${skuLinksHTML(it.sku)}</div>` : ""}</td>
      <td class="hide-m small mono">${esc(it.sealNo || "—")}</td>
      <td><span class="tag ${st[1]}">${esc(itemStL(it.status || "draft"))}</span></td>
      <td>${ro ? "" : `<div class="acts"><button type="button" data-mv="${it.id}:-1" ${idx === 0 ? "disabled" : ""}>↑</button><button type="button" data-mv="${it.id}:1" ${idx === arr.length - 1 ? "disabled" : ""}>↓</button><button type="button" class="edit" data-ed="${it.id}">${L("编辑", "Edit")}</button><button type="button" data-dup="${it.id}">${L("复制", "Dup")}</button><button type="button" class="del" data-rm="${it.id}">${L("删除", "Del")}</button></div>`}</td></tr>`;
    }).join("")}
    </table></div></div>`;
  }).join("") : `<div class="empty card" style="margin-top:14px">${L("这家供应商还没有颜色。点「添加颜色」从内部标准色库里挑选。", "No colours yet. Click '+ Add Colour' to add from Master Library.")}</div>`}`;

  $("#supBack").onclick = e => { e.preventDefault(); state.supId = null; render(); };
  if ($("#supGoSmps")) $("#supGoSmps").onclick = e => { e.preventDefault(); state.mTab = "samples"; state.smpFty = s.code; state.smpSt = "all"; go("master", { link: true }); };
  $("#supPpt").onclick = () => exportSupplierPPT(sid);
  $("#supXlsx").onclick = () => exportSupplierXlsx(sid);
  $("#verList").onclick = () => openVersions(sid);
  if (ro) return;
  if ($("#supNewSmp")) $("#supNewSmp").onclick = () => openNewSampleModal({ supplierCode: s.code });
  $("#supEdit").onclick = async () => {
    const vals = await promptBox(L("编辑供应商信息", "Edit Supplier"), [
      { label: L("供应商代码", "Code"), value: s.code },
      { label: L("供应商名称", "Name"), value: s.name },
      { label: L("主营品类（用 、 分隔）", "Categories"), value: (s.categories || []).join("、"), full: true },
      { label: L("对接人 / 联系方式", "Contact"), value: s.contact, full: true },
      { label: L("备注", "Notes"), value: s.note, type: "textarea", full: true }
    ]);
    if (!vals) return; const d = clone(s);
    [d.code, d.name] = [vals[0] || s.code, vals[1]]; d.categories = vals[2].split(/[、,，;；]/).map(x => x.trim()).filter(Boolean); d.contact = vals[3]; d.note = vals[4]; d.updatedAt = nowISO();
    await dbSet("suppliers", sid, d);
  };
  $("#itAdd").onclick = () => openItemEditor(sid, null);
  $("#itBatch").onclick = () => openBatchAdd(sid);
  $("#verSave").onclick = () => saveVersion(sid);
  $("#supCopy").onclick = () => newSupplier(sid);
  $("#supDel").onclick = async () => {
    if (!(await confirmBox(L(`确定删除供应商色库 <b>${esc(s.code)} ${esc(s.name || "")}</b>？`, `Delete supplier <b>${esc(s.code)} ${esc(s.name || "")}</b>?`), L("删除", "Delete")))) return;
    for (const vid of Object.keys(state.versions).filter(k => state.versions[k].supId === sid)) await dbDel("supplierVersions", vid);
    await dbDel("suppliers", sid); state.supId = null; toast(L("已删除", "Deleted")); render();
  };
  const mutate = async fn => { const d = clone(state.suppliers[sid]); fn(d); d.updatedAt = nowISO(); await dbSet("suppliers", sid, d); };
  $$("[data-ed]").forEach(b => b.onclick = () => openItemEditor(sid, b.dataset.ed));
  $$("[data-dup]").forEach(b => b.onclick = () => mutate(d => { const o = d.items.find(i => i.id === b.dataset.dup); const n = Object.assign(clone(o), { id: uidOf("i"), order: (o.order || 0) + 0.5, status: "draft", updatedAt: nowISO() }); d.items.push(n); renumber(d); }).then(() => toast(L("已复制一行", "Duplicated row"))));
  $$("[data-rm]").forEach(b => b.onclick = async () => { const o = s.items.find(i => i.id === b.dataset.rm); const m = state.master[o.masterId] || {}; if (!(await confirmBox(L(`从 ${esc(s.code)} 删除 <b>${esc(m.hb || "")} ${esc(m.nameZh || "")}</b>？`, `Remove <b>${esc(m.hb || "")} ${esc(m.nameEn || "")}</b> from ${esc(s.code)}?`), L("删除", "Delete")))) return; const brief = itemBrief(s, o); await mutate(d => { d.items = d.items.filter(i => i.id !== o.id); }); await appendHistory(o.masterId, L("移出供应商色库", "Removed from Supplier"), brief); });
  $$("[data-mv]").forEach(b => b.onclick = () => { const [iid, dir] = b.dataset.mv.split(":"); mutate(d => { const o = d.items.find(i => i.id === iid); const same = d.items.filter(i => i.type === o.type).sort((a, c) => (a.order || 0) - (c.order || 0)); const k = same.indexOf(o), j = k + (+dir); if (j < 0 || j >= same.length) return; const t = same[j].order; same[j].order = o.order; o.order = t; renumber(d); }); });
}
function itemBrief(s, it) { const sp = itemSpec(it); return `${s.code} · ${typeL(it.type)} · ${sp.mat} · ${sp.proc} · ${sp.fin}${it.type !== "textile" ? " · " + sp.gloss : ""} · ${sp.de}`; }
function applyMasterSpec(f, mid, appId) {
  const apps = mApps(state.master[mid]).filter(a => a.mat);
  const a = (appId && apps.find(x => x.id === appId)) || apps[0];
  if (!a) return;
  const [type, mat] = a.mat.split(":"); const t = stdType(type); if (!t) return;
  f.type = type; defaultsFor(type, f); f.material = mat;
  if (a.process && t.processes.some(p => p[0] === a.process)) f.process = a.process;
  if (appDE(a)) { f.deltaE = +a.deltaE; f.deltaESource = "manual"; }
  const sw = !!f.appId;
  if (sw || !f.products) f.products = a.productDesc ? a.productDesc.split(/\n/)[0].slice(0, 80) : (sw ? "" : f.products);
  if (sw || !f.sku) f.sku = a.repSku || (sw ? "" : f.sku);
  if (sw || a.sealNo) f.sealNo = a.sealNo || "";
  f.appId = a.id;
}
function renumber(d) { itemsSorted(d).forEach((it, i) => { it.order = i + 1; }); }

/* ---------- item editor ---------- */
function defaultsFor(type, f) {
  const t = stdType(type);
  f.material = (t.materials[0] || [])[0]; f.process = (t.processes[0] || [])[0]; f.finish = (t.finishes[0] || [])[0];
  f.gloss = t.hasGloss ? ((t.gloss.find(g => g.k === "g30") || t.gloss[0] || {}).k || "") : "";
  f.light = (t.light || []).slice(); f.extra = {}; f.deltaESource = "rule";
}
function itemForm(f, opts) {
  const ms = mList().filter(m => m.status !== "retired");
  const mq = (f._mq || "").toLowerCase();
  const shownM = ms.filter(m => !mq || [m.hb, m.nameZh, m.nameEn, mWebHex(m)].join(" ").toLowerCase().includes(mq));
  const t = f.type && f.type !== "tbd" ? stdType(f.type) : null;
  const m = f.masterId ? state.master[f.masterId] : null;
  const track = trackFor(t ? f.type : "metal", f);
  const ref = m && m.refs ? m.refs[track] : null;
  const sug = t ? suggestDE(f.type, f.process, f.finish, f.gloss) : { v: null, parts: [] };
  if (t && f.deltaESource === "rule") f.deltaE = sug.v;
  const batch = opts && opts.batch, supCode = (opts && opts.supCode) || "";
  const basis = f.basis === "sample" ? "sample" : "card";
  const smps = !batch && m && typeof samplesForSupplier === "function" ? samplesForSupplier(supCode).filter(x => x.hb === m.hb) : [];
  if (!batch && basis === "sample" && smps.length && !f.sampleId) {
    const pick = smps.find(x => x.status === "approved") || smps[0];
    f.sampleId = pick.id; f.sampleNo = pick.sampleNo || ""; f.sampleStatus = pick.status;
  }
  const basisBanner = () => {
    if (batch || !m || !f.type) return "";
    if (basis === "sample") {
      return `<div class="card panel" style="margin-top:8px;padding:10px 12px;border-color:var(--brand-100);background:#FDF9FC">
        <div class="row" style="margin-bottom:6px"><b class="small">${L("无色库供应商 · 寄色样由采购办确认", "No Card Library · Purchasing Office Sample Confirmation")}</b><span class="sp"></span><button type="button" class="btn sm" id="ieNewSmp">${L("＋ 立即发起寄色样", "+ Create Sample Request")}</button></div>
        ${smps.length ? `<div class="pickl" id="ieSmpPick" style="max-height:110px;margin-bottom:8px">${smps.map(x => `<button type="button" class="pk ${f.sampleId === x.id ? "on" : ""}" data-smp="${x.id}"><span><b>${esc(x.sampleNo || sampleStL(x.status))}</b><small>${esc(sampleStL(x.status))}${x.confirmedAt ? " · " + x.confirmedAt : ""}</small></span></button>`).join("")}</div>` : `<p class="muted small" style="margin:0 0 6px">${L("该工厂此颜色尚无色样记录，可点右侧「发起寄色样」或直接填写色样号。", "No sample record yet; click '+ Create Sample Request' or enter Sample No.")}</p>`}
        <div><label class="small">${L("色样标准号（采购办确认后签发，确认前可留空）", "Sample Standard No. (issued on Purchasing approval)")}</label><input class="f mono" id="ieSmpNo" value="${esc(f.sampleNo || "")}" placeholder="CS-2026-${esc(supCode || "SUP-DEMO")}-001"></div>
      </div>`;
    }
    return ref
      ? (ref.status === "confirmed" ? `<div class="rule">${L("将使用", "Using")} <b class="mono">${esc(trackLabel(ref))}</b>（${esc(trackTL(track))}）</div>` : `<div class="notice" style="margin-top:8px">${esc(m.hb)} ${L("卡号", "card")} <b class="mono">${esc(trackLabel(ref))}</b> ${L("还是待确认，导出时会标注“卡号待确认”。", "is Pending QA.")}</div>`)
      : `<div class="notice" style="margin-top:8px;background:#FDECE6;border-color:#F5C3B1;color:#8A2A0A">${esc(m.hb)} ${L("还没有", "has no ")}${trackTL(track)} ${L("卡号。若该工厂没有标准色卡，请在上方切换为「寄色样确认」。", "card yet. Switch to 'Colour Sample' above if this supplier has no card library.")}</div>`;
  };
  return `
  <div class="sec" style="margin-top:0"><h4>① ${batch ? L("选择要加入的颜色（可多选）", "Select Colours (Multi-select)") : L("选择公司颜色（来自内部标准色库）", "Select Master Colour")}</h4>
    ${searchBox("ieMQ", L("搜 HB 色号、Web HEX 或色名", "Search HB, Web HEX or name"), f._mq || "", "max-width:none;margin-bottom:8px")}
    <div class="pickl" id="ieM">${shownM.map(x => { const on = batch ? (f._multi || []).includes(x.id) : x.id === f.masterId; return `<button type="button" class="pk ${on ? "on" : ""}" data-mid="${x.id}"><i class="sq" style="background:${mHex(x)}"></i><span><b>${esc(x.hb)}</b><small>${esc(isEn() ? x.nameEn : x.nameZh)} ${esc(isEn() ? x.nameZh : x.nameEn)}</small></span></button>`; }).join("")}</div>
    ${!batch && m && mApps(m).some(a => a.mat) ? `<div class="appsel" id="ieApp"><span class="muted small">${L("按应用记录带出：", "Pre-fill from App:")}</span>${mApps(m).filter(a => a.mat).map(a => `<button type="button" data-app="${a.id}" class="${f.appId === a.id ? "on" : ""}">${esc(appBrief(a))}</button>`).join("")}</div>` : ""}
  </div>
  <div class="sec"><h4>② ${L("产品类型与标准依据", "Product Type & Standard Basis")}</h4>
    <div class="seg" id="ieBasis" style="margin-bottom:10px">
      <button type="button" data-basis="card" class="${basis !== "sample" ? "on" : ""}">${L("标准色卡号（RAL / PANTONE）", "Standard Colour Card")}</button>
      <button type="button" data-basis="sample" class="${basis === "sample" ? "on" : ""}">${L("寄色样确认（无色库供应商）", "Colour Sample (No Card Library)")}</button>
    </div>
    <div class="types" id="ieT">${TYPES.map(k => { const s = stdType(k); return `<button type="button" data-t="${k}" class="${f.type === k ? "on" : ""}"><b><span class="ic ${k}" style="display:inline-grid;width:22px;height:22px;border-radius:6px;font-size:12px;margin-right:6px;vertical-align:-4px">${typeIcL(k)}</span>${esc(typeL(k))}</b><small>${basis === "sample" ? L("采购办确认色样", "Purchasing Sample") : esc(CARD_OF_TYPE[k])} · ${s.hasGloss ? L("需定光泽度", "Gloss") : L("不测光泽", "No Gloss")} · ΔE ${s.deBase}</small></button>`; }).join("")}</div>
    ${basisBanner()}
  </div>
  ${t ? `<div class="sec"><h4>③ ${esc(typeL(f.type))} ${L("标准参数", "Parameters")}</h4>
    <div class="form">
      <div><label>${L("材质", "Material")}</label><select class="f" id="ieMat">${t.materials.map(([k, l]) => `<option value="${k}" ${k === f.material ? "selected" : ""}>${esc(optLabelL(f.type, "materials", k, l))}</option>`).join("")}</select></div>
      <div><label>${L("工艺", "Process")}</label><select class="f" id="iePro">${t.processes.map(([k, l]) => `<option value="${k}" ${k === f.process ? "selected" : ""}>${esc(optLabelL(f.type, "processes", k, l))}</option>`).join("")}</select></div>
      <div><label>${L("表面效果 / 组织", "Finish / Weave")}</label><select class="f" id="ieFin">${t.finishes.map(([k, l]) => `<option value="${k}" ${k === f.finish ? "selected" : ""}>${esc(optLabelL(f.type, "finishes", k, l))}</option>`).join("")}</select></div>
      <div><label>${L("光泽度（60°）", "Gloss (60°)")}</label>${t.hasGloss ? `<select class="f" id="ieGl">${t.gloss.map(x => `<option value="${x.k}" ${x.k === f.gloss ? "selected" : ""}>${x.gu} GU ± ${x.tol}</option>`).join("")}</select>` : `<input class="f" disabled value="${L("布料不测光泽", "N/A for textile")}">`}</div>
      <div><label>${L("色差上限 ΔE00", "Max ΔE00")}</label><input class="f mono" id="ieDE" type="number" step="0.1" min="0.1" value="${f.deltaE == null ? "" : f.deltaE}"><div class="rule">${L("按检验标准", "Per Std")} ≤ ${sug.v} (${esc(sug.parts.join(" "))})${f.deltaESource === "rule" ? L(" · 跟随规则", " · Auto") : ` · <a href="#" id="ieDEr">${L("恢复标准值", "Reset")}</a>`}</div></div>
      <div><label>${L("评定光源", "Illuminants")}</label><div class="lights" id="ieL">${LIGHTS.map(l => `<label><input type="checkbox" value="${l}" ${(f.light || []).includes(l) ? "checked" : ""}>${l}</label>`).join("")}</div></div>
      ${(t.extras || []).map(([k, l]) => `<div><label>${esc(optLabelL(f.type, "extras", k, l))}</label><input class="f" data-ex="${k}" value="${esc((f.extra || {})[k] || "")}"></div>`).join("")}
    </div></div>
  <div class="sec"><h4>④ ${L("适用产品与封样", "Products & Seal")}</h4>
    <div class="form">
      <div class="full"><label>${L("适用产品 / 部件", "Applicable Products / Parts")}</label><input class="f" id="ieProd" value="${esc(f.products || "")}"></div>
      <div><label>${L("款号 / SKU（选填）", "SKU (Optional)")}</label><input class="f" id="ieSku" value="${esc(f.sku || "")}"></div>
      <div><label>${L("封样号", "Seal No.")}</label><input class="f mono" id="ieSeal" value="${esc(f.sealNo || "")}" placeholder="FS-2026-0001"></div>
      <div><label>${L("状态", "Status")}</label><select class="f" id="ieSt">${Object.entries(ITEM_STATUS).map(([k]) => `<option value="${k}" ${k === f.status ? "selected" : ""}>${esc(itemStL(k))}</option>`).join("")}</select></div>
      <div><label>${L("工厂色卡 / 叫法", "Factory Card / Name")}</label><input class="f" id="ieFac" value="${esc(f.facCard || "")}"></div>
      <div class="full"><label>${L("备注", "Notes")}</label><input class="f" id="ieNote" value="${esc(f.note || "")}"></div>
    </div></div>` : `<p class="muted" style="margin:16px 0 0">${L("先选择产品类型，再填写对应的标准参数。", "Select a product type above first.")}</p>`}`;
}
function grabItem(f, m) {
  const val = s => { const e = $(s, m); return e ? e.value : undefined; };
  if ($("#ieSmpNo", m)) f.sampleNo = val("#ieSmpNo").trim();
  if ($("#ieMat", m)) {
    const prevKey = [f.process, f.finish, f.gloss].join("|");
    f.material = val("#ieMat"); f.process = val("#iePro"); f.finish = val("#ieFin"); if ($("#ieGl", m)) f.gloss = val("#ieGl");
    const de = val("#ieDE");
    const keyChanged = prevKey !== [f.process, f.finish, f.gloss].join("|");
    if (!keyChanged && de !== "" && +de !== +f.deltaE) { f.deltaE = Math.round(+de * 10) / 10; f.deltaESource = "manual"; }
    f.light = $$("#ieL input", m).filter(x => x.checked).map(x => x.value);
    f.extra = {}; $$("[data-ex]", m).forEach(e => { if (e.value.trim()) f.extra[e.dataset.ex] = e.value.trim(); });
    f.products = val("#ieProd"); f.sku = val("#ieSku"); f.sealNo = val("#ieSeal"); f.status = val("#ieSt"); f.note = val("#ieNote"); if ($("#ieFac", m)) f.facCard = val("#ieFac");
  }
  f._mq = val("#ieMQ") || "";
}
function finalizeItem(f) {
  const t = stdType(f.type), g = t.hasGloss ? t.gloss.find(x => x.k === f.gloss) : null;
  const m = (f.masterId && state.master[f.masterId]) || { hb: f.hb || "?", nameZh: f.nameZh || "", nameEn: f.nameEn || "" };
  const track = trackFor(f.type, f), ref = m.refs ? m.refs[track] : null;
  const isSample = f.basis === "sample";
  const smp = isSample && f.sampleId && state.samples ? state.samples[f.sampleId] : null;
  const sampleNo = isSample ? ((smp && smp.sampleNo) || f.sampleNo || "") : "";
  const sampleStatus = isSample ? ((smp && smp.status) || f.sampleStatus || (sampleNo ? "approved" : "need_sample")) : "";
  return {
    id: f.id || uidOf("i"), masterId: f.masterId || "", outOf49: !!f.outOf49, type: f.type, material: f.material, process: f.process, finish: f.finish,
    gloss: g ? g.k : "", glossGU: g ? g.gu : null, glossTol: g ? g.tol : null, deltaE: f.deltaE, deltaESource: f.deltaESource,
    light: f.light, extra: f.extra || {}, products: f.products || "", sku: f.sku || "", sealNo: f.sealNo || "", status: f.status || "draft", note: f.note || "", facCard: f.facCard || "",
    appId: f.appId || "",
    basis: isSample ? "sample" : "card",
    sampleId: isSample ? (f.sampleId || "") : "",
    sampleNo, sampleStatus,
    card: (!isSample && (ref || f.card)) ? (ref ? { system: ref.system, code: ref.code, status: ref.status } : f.card) : null,
    crossSystem: !!f.crossSystem, nearestExpected: f.nearestExpected || null, notInCatalog: !!f.notInCatalog,
    canComply: f.canComply || "", canComplyRaw: f.canComplyRaw || "",
    hb: m.hb, nameZh: m.nameZh, nameEn: m.nameEn,
    order: f.order || 9999, updatedAt: nowISO()
  };
}
function openItemEditor(sid, itemId, preset) {
  const s = state.suppliers[sid];
  const f = itemId ? clone(s.items.find(i => i.id === itemId)) : Object.assign({ status: "draft", type: "", masterId: "", basis: "card" }, preset || {});
  if (f.type === "tbd") f.type = "";
  if (itemId) f.deltaESource = f.deltaESource || "manual";
  else if (f.masterId && !f.type) applyMasterSpec(f, f.masterId, f.appId);
  const paint = () => openModal(`<div class="dh"><h3>${itemId ? L("编辑颜色", "Edit Colour") : L("添加颜色", "Add Colour")} · ${esc(s.code)}</h3><button class="x" data-mclose>×</button></div><div class="db">${itemForm(f, { supCode: s.code })}</div>
    <div class="df"><span class="muted small" style="margin-right:auto">${L("保存后可随时修改；导出 PPT 以此为准。", "Saved parameters drive PPT/Excel exports.")}</span><button class="btn" data-mclose>${L("取消", "Cancel")}</button><button class="btn pri" id="ieOk" type="button">${itemId ? L("保存修改", "Save") : L("加入色库", "Add")}</button></div>`, m => {
    $$("#ieM [data-mid]", m).forEach(b => b.onclick = () => { grabItem(f, m); f.masterId = b.dataset.mid; f.outOf49 = false; f.sampleId = ""; f.sampleNo = ""; if (!itemId) { f.appId = ""; if (!f.type) applyMasterSpec(f, f.masterId); } paint(); });
    bindSearch($("#ieMQ", m), () => { const p = $("#ieMQ", m).selectionStart; grabItem(f, m); paint(); refocus("#ieMQ", p); }, 150);
    $$("#ieBasis [data-basis]", m).forEach(b => b.onclick = () => { grabItem(f, m); f.basis = b.dataset.basis; paint(); });
    $$("#ieSmpPick [data-smp]", m).forEach(b => b.onclick = () => { grabItem(f, m); const x = state.samples[b.dataset.smp]; f.sampleId = b.dataset.smp; if (x) { f.sampleNo = x.sampleNo || ""; f.sampleStatus = x.status; } paint(); });
    if ($("#ieNewSmp", m)) $("#ieNewSmp", m).onclick = () => { grabItem(f, m); openNewSampleModal({ supplierCode: s.code, masterId: f.masterId, productType: f.type || "textile", skus: f.sku || "" }, (newId, doc) => { f.basis = "sample"; f.sampleId = newId; f.sampleNo = doc.sampleNo || ""; f.sampleStatus = doc.status; paint(); }); };
    $$("#ieApp [data-app]", m).forEach(b => b.onclick = () => { grabItem(f, m); applyMasterSpec(f, f.masterId, b.dataset.app); paint(); });
    $$("#ieT [data-t]", m).forEach(b => b.onclick = () => { grabItem(f, m); if (f.type !== b.dataset.t) { f.type = b.dataset.t; defaultsFor(f.type, f); f.appId = ""; } paint(); });
    ["#ieMat", "#iePro", "#ieFin", "#ieGl"].forEach(sel => { const e = $(sel, m); if (e) e.onchange = () => { grabItem(f, m); paint(); }; });
    if ($("#ieDE", m)) $("#ieDE", m).onchange = () => { grabItem(f, m); paint(); };
    if ($("#ieDEr", m)) $("#ieDEr", m).onclick = e => { e.preventDefault(); grabItem(f, m); f.deltaESource = "rule"; paint(); };
    $("#ieOk", m).onclick = async () => {
      grabItem(f, m);
      if (!f.masterId && !f.outOf49) { toast(L("请先选择公司颜色", "Select a Master colour")); return; }
      if (!f.type) { toast(L("请选择产品类型", "Select product type")); return; }
      const mm = (f.masterId && state.master[f.masterId]) || { hb: f.hb || "?" }, track = trackFor(f.type, f);
      if (f.basis !== "sample" && !(mm.refs && mm.refs[track]) && !f.card) { toast(L(`${mm.hb} 没有${trackTL(track)}卡号；无色卡供应商请切换为「寄色样确认」`, `${mm.hb} has no ${trackTL(track)} card; switch to Colour Sample mode if no card library`)); return; }
      if (!f.light || !f.light.length) { toast(L("请至少选一个评定光源", "Select at least one illuminant")); return; }
      if (!(f.deltaE > 0)) { toast(L("请填写色差上限", "Enter ΔE tolerance")); return; }
      const dup = (s.items || []).find(i => i.id !== f.id && i.masterId === f.masterId && i.type === f.type && i.material === f.material && i.process === f.process && i.finish === f.finish && i.gloss === f.gloss && i.hb === f.hb);
      if (dup) { toast(L("这家供应商已有完全相同的颜色与参数", "Duplicate colour & parameters already exist")); return; }
      const d = clone(state.suppliers[sid]); const it = finalizeItem(f);
      if (itemId) d.items = d.items.map(i => i.id === itemId ? Object.assign(it, { order: i.order }) : i); else d.items.push(it);
      renumber(d); d.updatedAt = nowISO(); await dbSet("suppliers", sid, d); closeModal(); toast((itemId ? L("已更新 ", "Updated ") : L("已加入 ", "Added ")) + mm.hb);
      await appendHistory(f.masterId, itemId ? L("供应商参数修改", "Supplier Spec Updated") : L("加入供应商色库", "Added to Supplier"), itemBrief(d, it));
    };
  }, true);
  paint();
}
function openBatchAdd(sid) {
  const s = state.suppliers[sid];
  const f = { status: "draft", type: "", basis: "card", _multi: [] };
  const paint = () => openModal(`<div class="dh"><h3>${L("批量添加", "Batch Add")} · ${esc(s.code)}</h3><button class="x" data-mclose>×</button></div><div class="db"><div class="notice brand" style="margin-bottom:12px">${L("一次选多个颜色，用同一组参数加入；选择「寄色样确认」时可加入无卡号的颜色。", "Select multiple colours at once; choose 'Colour Sample' mode for suppliers without card numbers.")}</div>${itemForm(f, { batch: true, supCode: s.code })}</div>
    <div class="df"><span class="muted small" style="margin-right:auto">${L("已选", "Selected")} ${f._multi.length}</span><button class="btn" data-mclose>${L("取消", "Cancel")}</button><button class="btn pri" id="ibOk" type="button">${L("加入", "Add")} ${f._multi.length}</button></div>`, m => {
    $$("#ieM [data-mid]", m).forEach(b => b.onclick = () => { grabItem(f, m); const k = b.dataset.mid, i = f._multi.indexOf(k); if (i >= 0) f._multi.splice(i, 1); else f._multi.push(k); paint(); });
    bindSearch($("#ieMQ", m), () => { const p = $("#ieMQ", m).selectionStart; grabItem(f, m); paint(); refocus("#ieMQ", p); }, 150);
    $$("#ieBasis [data-basis]", m).forEach(b => b.onclick = () => { grabItem(f, m); f.basis = b.dataset.basis; paint(); });
    $$("#ieT [data-t]", m).forEach(b => b.onclick = () => { grabItem(f, m); if (f.type !== b.dataset.t) { f.type = b.dataset.t; defaultsFor(f.type, f); f.appId = ""; } paint(); });
    ["#ieMat", "#iePro", "#ieFin", "#ieGl"].forEach(sel => { const e = $(sel, m); if (e) e.onchange = () => { grabItem(f, m); paint(); }; });
    if ($("#ieDE", m)) $("#ieDE", m).onchange = () => { grabItem(f, m); paint(); };
    if ($("#ieDEr", m)) $("#ieDEr", m).onclick = e => { e.preventDefault(); grabItem(f, m); f.deltaESource = "rule"; paint(); };
    $("#ibOk", m).onclick = async () => {
      grabItem(f, m);
      if (!f._multi.length) { toast(L("请至少选一个颜色", "Select at least one colour")); return; }
      if (!f.type) { toast(L("请选择产品类型", "Select product type")); return; }
      const track = trackFor(f.type, f), isSample = f.basis === "sample";
      const d = clone(state.suppliers[sid]); const added = [], skipped = [];
      for (const mid of f._multi) {
        const mm = state.master[mid];
        if (!isSample && (!mm.refs || !mm.refs[track])) { skipped.push(mm.hb); continue; }
        if ((d.items || []).some(i => i.masterId === mid && i.type === f.type && i.material === f.material && i.process === f.process && i.finish === f.finish && i.gloss === f.gloss)) { skipped.push(mm.hb); continue; }
        let sampleId = "", sampleNo = "", sampleStatus = "need_sample";
        if (isSample) {
          const ex = samplesForSupplier(s.code).find(x => x.hb === mm.hb);
          if (ex) { sampleId = ex.id; sampleNo = ex.sampleNo || ""; sampleStatus = ex.status; }
        }
        d.items.push(finalizeItem(Object.assign({}, f, { masterId: mid, id: null, sampleId, sampleNo, sampleStatus }))); added.push(mm.hb);
      }
      renumber(d); d.updatedAt = nowISO(); await dbSet("suppliers", sid, d); closeModal();
      for (const it of d.items.filter(i => added.includes(i.hb) && f._multi.includes(i.masterId) && i.type === f.type)) await appendHistory(it.masterId, L("加入供应商色库", "Added to Supplier"), itemBrief(d, it));
      toast(L(`已加入 ${added.length} 色`, `Added ${added.length}`) + (skipped.length ? ` (${L("跳过", "skipped")}: ${skipped.join(", ")})` : ""), 4200);
    };
  }, true);
  paint();
}
function chooseSupplierFor(mid, appId) {
  const list = supList(), m = state.master[mid];
  openModal(`<div class="dh"><h3>${L("把", "Add")} ${esc(m.hb)} ${esc(isEn() ? m.nameEn : m.nameZh)} ${L("加入哪家供应商？", "to which supplier?")}</h3><button class="x" data-mclose>×</button></div>
  <div class="db"><div class="pickl">${list.map(s => `<button type="button" class="pk" data-sid="${s.id}"><span><b>${esc(s.code)}</b><small>${esc(s.name || "")} · ${(s.items || []).length}</small></span></button>`).join("") || `<span class="muted">${L("还没有供应商色库", "No suppliers yet")}</span>`}</div>
  ${state.ro ? "" : `<button type="button" class="btn" id="csNew" style="margin-top:12px;width:100%;border-style:dashed">${L(`＋ 新建供应商，并把 ${m.hb} 加进去`, `+ New Supplier & Add ${m.hb}`)}</button>`}</div>
  <div class="df"><button class="btn" data-mclose>${L("取消", "Cancel")}</button></div>`, md => {
    if ($("#csNew", md)) $("#csNew", md).onclick = async () => { closeModal(); const sid = await newSupplier(); if (!sid) return; go("sup", { link: true }); setTimeout(() => openItemEditor(sid, null, { masterId: mid, appId: appId || "" }), 150); };
    $$("[data-sid]", md).forEach(b => b.onclick = () => { closeModal(); state.supId = b.dataset.sid; go("sup", { link: true }); setTimeout(() => openItemEditor(b.dataset.sid, null, { masterId: mid, appId: appId || "" }), 150); });
  });
}

/* ---------- versions ---------- */
async function saveVersion(sid) {
  const s = state.suppliers[sid];
  const vals = await promptBox(L(`保存 ${s.code} 的新版本 v${(s.version || 0) + 1}`, `Save ${s.code} v${(s.version || 0) + 1}`), [{ label: L("版本说明", "Version Note"), ph: L("例如：首次发厂版本 / 新增 3 个布料色", "e.g. Initial release"), full: true }], L("保存版本", "Save Version"));
  if (!vals) return;
  const n = (s.version || 0) + 1;
  await dbSet("supplierVersions", `${sid}__v${n}`, { supId: sid, v: n, code: s.code, name: s.name, note: vals[0], at: nowISO(), items: clone(s.items || []), count: (s.items || []).length });
  const d = clone(s); d.version = n; d.updatedAt = nowISO(); await dbSet("suppliers", sid, d);
  toast(L(`已保存 ${s.code} v${n}`, `Saved ${s.code} v${n}`));
}
function openVersions(sid) {
  const s = state.suppliers[sid];
  const vs = Object.entries(state.versions).filter(([, x]) => x.supId === sid).sort((a, b) => b[1].v - a[1].v);
  openModal(`<div class="dh"><h3>${esc(s.code)} ${L("版本记录", "Version History")}</h3><button class="x" data-mclose>×</button></div>
  <div class="db">${vs.length ? `<table class="t"><tr><th>${L("版本", "Ver")}</th><th>${L("保存时间", "Saved At")}</th><th>${L("颜色数", "Colours")}</th><th>${L("说明", "Note")}</th><th></th></tr>${vs.map(([id, x]) => `<tr><td class="mono"><b>v${x.v}</b></td><td class="small">${esc(String(x.at).slice(0, 16).replace("T", " "))}</td><td>${x.count}</td><td class="small">${esc(x.note || "")}</td><td><div class="acts"><button type="button" data-vp="${id}">${L("导出 PPT", "Export PPT")}</button>${state.ro ? "" : `<button type="button" data-vr="${id}">${L("恢复为当前", "Restore")}</button>`}</div></td></tr>`).join("")}</table>` : `<div class="empty">${L("还没有保存过版本。", "No saved versions yet.")}</div>`}</div>
  <div class="df"><button class="btn" data-mclose>${L("关闭", "Close")}</button></div>`, m => {
    $$("[data-vp]", m).forEach(b => b.onclick = () => { const x = state.versions[b.dataset.vp]; exportSupplierPPT(sid, x); });
    $$("[data-vr]", m).forEach(b => b.onclick = async () => { const x = state.versions[b.dataset.vr]; closeModal(); if (!(await confirmBox(L(`把 ${esc(s.code)} 恢复为 v${x.v}？`, `Restore ${esc(s.code)} to v${x.v}?`), L("恢复", "Restore")))) return; const d = clone(state.suppliers[sid]); d.items = clone(x.items); d.updatedAt = nowISO(); await dbSet("suppliers", sid, d); toast(L("已恢复为 v", "Restored v") + x.v); });
  });
}
