/* ===== 03d purchasing survey & draft suggested standard numbers (采购收集汇总与草案建议) ===== */
const COLL = window.__HB_COLLECTION__ || null;

function collMeta() {
  return (COLL && COLL.meta) || {
    sourceFile: "—", importedAt: "—", deadline: "2026-12-14",
    totalFactories: 0, activeFactories: 0, excludedFactories: 0,
    repliedWithCodesFactories: 0, repliedNoCardFactories: 0, awaitingReplyFactories: 0,
    validCatalogRows: 0, crossSystemRows: 0, needsSampleRows: 0,
    draftSuggestedSlots: 0, pilotConfirmedSlots: 0
  };
}
function collRepliedBadge() {
  const m = collMeta();
  return (m.repliedWithCodesFactories || 0) + (m.repliedNoCardFactories || 0);
}
function findSupplierIdByCode(code) {
  const c = String(code || "").trim();
  const hit = Object.entries(state.suppliers || {}).find(([, s]) => s && (s.code === c || s.code === "SUP-DEMO" + c));
  return hit ? hit[0] : "";
}
function complyBadge(c, raw) {
  const map = {
    yes: ["ok", L("能按统一标准做", "Can Comply")],
    conditional: ["cand", L("有条件能", "Conditional")],
    no: ["warn", L("不能", "Cannot")],
    pilot: ["brand", L("试点已有", "Pilot")],
    feedback: ["gray", L("待拆分反馈", "Feedback")],
    transferred: ["gray", L("已转单", "Transferred")],
    pending: ["gray", L("未填", "Blank")]
  };
  const [cls, lb] = map[c] || ["gray", raw || "—"];
  return `<span class="tag ${cls}" title="${esc(raw || "")}">${esc(lb)}</span>`;
}

function drawCollectionTab(v, headHTML) {
  if (!COLL) {
    v.innerHTML = headHTML + `<div class="empty card">${L("暂无采购收集数据。请运行 scripts/import_purchasing_collection.py 导入。", "No purchasing survey data loaded.")}</div>`;
    return;
  }
  const M = collMeta(), sub = state.collSub || "draft", q = (state.collQ || "").trim().toLowerCase();
  const subs = [
    ["draft", L("草案建议色号", "Draft Suggestions"), M.draftSuggestedSlots],
    ["factories", L("已回传工厂", "Replied Factories"), M.repliedWithCodesFactories + M.repliedNoCardFactories],
    ["awaiting", L("待回传 / 待拆分", "Awaiting Reply"), M.awaitingReplyFactories + COLL.factories.filter(f => f.needsFabricBreakdown).length],
    ["excluded", L("已排除工厂", "Excluded"), M.excludedFactories]
  ];
  let body = "";
  if (sub === "draft") {
    const ms = mList().filter(m => {
      const bt = COLL.draftSuggestions[m.hb] || {};
      if (!Object.keys(bt).length) return false;
      if (!q) return true;
      return [m.hb, m.nameZh, m.nameEn, mWebHex(m), JSON.stringify(bt)].join(" ").toLowerCase().includes(q);
    });
    body = `<div class="card" style="overflow:auto"><table class="t">
      <tr><th style="white-space:nowrap">${L("公司色号", "HB Code")}</th><th>${L("颜色", "Colour")}</th><th>${L("材质轨道", "Track")}</th><th>${L("状态", "Status")}</th><th>${L("建议 / 确认卡号", "Card")}</th><th class="hide-m">${L("支持工厂", "Factories")}</th><th class="hide-m">${L("备选 / 提示", "Notes")}</th><th></th></tr>
      ${ms.flatMap(m => TRACKS.map(tr => [m, tr, (COLL.draftSuggestions[m.hb] || {})[tr]]).filter(x => x[2])).map(([m, tr, info]) => {
        const sug = info.suggested, st = info.status;
        const stTag = st === "confirmed_pilot"
          ? `<span class="tag ok">${L("已确认", "Confirmed")}</span>`
          : st === "draft_pending"
          ? `<span class="tag badge-draft">${L("草案 · 待定", "Draft")}</span>`
          : st === "cross_system_only"
          ? `<span class="tag cand">${L("跨体系", "Cross-Sys")}</span>`
          : `<span class="tag warn">${L("需寄色样", "Sample")}</span>`;
        const canAdopt = !state.ro && st === "draft_pending" && sug && !(m.refs && m.refs[tr]);
        const comp = (info.competing || []).map(c => `${c.display}(${c.factories.length})`).join(" · ");
        const cross = (info.crossHints || []).map(h => h.nearestExpected ? `${h.factoryCode}:${h.reportedDisplay}→${h.nearestExpected.code}` : `${h.factoryCode}:${h.reportedDisplay}`).join("；");
        const facs = sug && sug.factories ? sug.factories.map(f => f.factoryCode).join(", ") : (info.needsSampleCount ? L(`${info.needsSampleCount} 厂需寄样`, `${info.needsSampleCount} sample`) : "—");
        return `<tr>
          <td class="mono" style="white-space:nowrap"><a href="#" data-openm="${m.id}"><b>${esc(m.hb)}</b></a></td>
          <td style="white-space:nowrap"><span class="sq" style="background:${mWebHex(m)};width:18px;height:18px;margin-right:6px"></span><b>${esc(isEn() ? m.nameEn : m.nameZh)}</b> <span class="muted small mono">${esc(mWebHex(m))}</span></td>
          <td class="small" style="white-space:nowrap">${esc(trackSL(tr))}</td>
          <td>${stTag}</td>
          <td style="white-space:nowrap">${sug ? `<span class="refp ${st === "draft_pending" ? "cand" : ""}"><i style="background:${sug.hex || "#ccc"}"></i>${esc(sug.display)}</span>` : "—"}</td>
          <td class="hide-m small">${esc(facs)}</td>
          <td class="hide-m small muted" style="max-width:300px">${esc([comp, cross].filter(Boolean).join(" | ") || "—")}</td>
          <td>${canAdopt ? `<button type="button" class="btn sm" data-adopt="${m.id}|${tr}|${esc(sug.sys)}|${esc(sug.code)}">${L("采纳", "Adopt")}</button>` : ""}</td>
        </tr>`;
      }).join("") || `<tr><td colspan="8" class="empty">${L("没有匹配项", "No matches")}</td></tr>`}
    </table></div>`;
  } else if (sub === "factories") {
    const facs = COLL.factories.filter(f => f.factoryStatus !== "awaiting_reply").filter(f => !q || [f.factoryCode, f.buyer, f.materials.join(" "), f.complianceSummary.join(" ")].join(" ").toLowerCase().includes(q));
    body = `<div class="card" style="overflow:auto"><table class="t">
      <tr><th>${L("工厂号", "Factory")}</th><th>${L("采购", "Buyer")}</th><th>${L("状态", "Status")}</th><th>${L("涉及材质", "Materials")}</th><th>${L("颜色数", "Colours")}</th><th>${L("有效卡号", "Valid Cards")}</th><th>${L("需寄色样", "Needs Sample")}</th><th>${L("配合度说明", "Compliance Summary")}</th><th></th></tr>
      ${facs.map(f => {
        const sid = findSupplierIdByCode(f.factoryCode);
        const st = f.factoryStatus === "replied_codes"
          ? `<span class="tag ok">${L("已回传卡号", "Replied w/ Codes")}</span>`
          : f.needsFabricBreakdown
          ? `<span class="tag cand">${L("待按布料拆分", "Needs Breakdown")}</span>`
          : `<span class="tag warn">${L("无色卡需寄样", "No Card / Sample")}</span>`;
        return `<tr><td class="mono"><b>${esc(f.factoryCode)}</b></td><td>${esc(f.buyer)}</td><td>${st}</td>
          <td class="small">${esc(f.materials.join("、") || "—")}</td><td class="mono">${f.totalRows}</td>
          <td class="mono">${f.validCatalogCodes}</td>
          <td class="mono">${f.needsSampleCount ? `<a href="#" data-gosmp="${esc(f.factoryCode)}" class="warn-t">${f.needsSampleCount} ${L("项 →", "items →")}</a>` : "0"}</td>
          <td class="small">${esc(f.complianceSummary.join("；") || "—")}</td>
          <td>${sid ? `<div class="acts"><button type="button" data-gosup="${esc(sid)}">${L("打开色库 →", "Open Library →")}</button><button type="button" data-supppt="${esc(sid)}">${L("PPT", "PPT")}</button></div>` : ""}</td></tr>`;
      }).join("")}
    </table></div>
    ${COLL.nonStandardRows && COLL.nonStandardRows.length ? `<div class="card panel" style="margin-top:12px"><p class="h2" style="font-size:15px">${L("49 标准色之外的工厂上报颜色", "Reported Colours Outside the 49 Standard List")}</p>
      <table class="t" style="margin-top:8px"><tr><th>${L("工厂", "Factory")}</th><th>${L("采购", "Buyer")}</th><th>${L("上报中英文", "Reported Name")}</th><th>${L("材质", "Material")}</th><th>${L("填报色号", "Reported Code")}</th><th>${L("配合度 / 说明", "Notes")}</th></tr>
      ${COLL.nonStandardRows.map(r => `<tr><td class="mono">${esc(r.factoryCode)}</td><td>${esc(r.buyer)}</td><td>${esc(r.reportedZh)} / ${esc(r.reportedEn)}</td><td class="small">${esc(r.matRaw)}</td><td class="mono">${esc(r.codeRaw)}</td><td class="small">${esc(r.canComplyRaw)}</td></tr>`).join("")}
      </table></div>` : ""}`;
  } else if (sub === "awaiting") {
    const aw = COLL.factories.filter(f => f.factoryStatus === "awaiting_reply" || f.needsFabricBreakdown);
    body = `<div class="card" style="overflow:auto"><table class="t">
      <tr><th>${L("工厂号", "Factory")}</th><th>${L("采购", "Buyer")}</th><th>${L("当前状态", "Status")}</th><th>${L("待确认颜色数", "Colours")}</th><th>${L("说明", "Notes")}</th><th></th></tr>
      ${aw.map(f => {
        const sid = findSupplierIdByCode(f.factoryCode);
        return `<tr><td class="mono"><b>${esc(f.factoryCode)}</b></td><td>${esc(f.buyer)}</td>
        <td>${f.needsFabricBreakdown ? `<span class="tag cand">${L("待按布料材质拆分", "Needs Fabric Breakdown")}</span>` : `<span class="tag gray">${L("待回传（截止 " + M.deadline + "）", "Awaiting Reply (Due " + M.deadline + ")")}</span>`}</td>
        <td class="mono">${f.totalRows}</td><td class="small">${esc(f.complianceSummary.join("；") || L("尚未回传", "Not yet returned"))}</td>
        <td>${sid ? `<div class="acts"><button type="button" data-gosup="${esc(sid)}">${L("打开色库 →", "Open Library →")}</button><button type="button" data-supppt="${esc(sid)}">${L("PPT", "PPT")}</button></div>` : ""}</td></tr>`;
      }).join("")}
    </table></div>`;
  } else {
    body = `<div class="notice brand" style="margin-bottom:12px"><span>${L("以下工厂因「不再合作 / 工厂破产 / 木制品不在 V1.0 范围」单独列出，不计入有效收集进度。", "Excluded factories (stopped, bankrupt, or wood out of V1.0 scope) are tracked separately and excluded from active completion KPIs.")}</span></div>
    <div class="card" style="overflow:auto"><table class="t">
      <tr><th>${L("工厂号", "Factory")}</th><th>${L("采购", "Buyer")}</th><th>${L("排除原因", "Reason")}</th><th>${L("原表颜色数", "Rows")}</th></tr>
      ${COLL.excludedFactories.map(ex => `<tr><td class="mono"><b>${esc(ex.factoryCode)}</b></td><td>${esc(ex.buyer)}</td><td>${esc(ex.reason)}</td><td class="mono">${ex.colourCount}</td></tr>`).join("")}
    </table></div>`;
  }

  v.innerHTML = headHTML + `
    <div class="row" style="margin-bottom:12px">
      <div><p class="h2">${L("12/09 采购收集归档（历史溯源）", "12/09 Purchasing Survey Archive")}</p>
        <p class="sub">${L(`来源：${M.sourceFile}（有效跟进 ${M.activeFactories} 家 · 已交卡号 ${M.repliedWithCodesFactories} 家 · 无色卡寄样 ${M.repliedNoCardFactories} 家 · 待回传 ${M.awaitingReplyFactories} 家）`, `Source: ${M.sourceFile} (${M.activeFactories} active · ${M.repliedWithCodesFactories} codes · ${M.repliedNoCardFactories} samples · ${M.awaitingReplyFactories} awaiting)`)}</p></div>
      <span class="sp"></span>
      <button class="btn sm" type="button" id="collXlsx">${L("导出收集汇总 Excel", "Export Survey (.xlsx)")}</button>
    </div>
    <div class="row" style="margin-bottom:12px">
      <div class="seg" id="collSub">${subs.map(([k, lb, cnt]) => `<button type="button" data-csub="${k}" class="${sub === k ? "on" : ""}">${esc(lb)}<small>${cnt}</small></button>`).join("")}</div>
      ${searchBox("collQ", L("搜 HB 色号、色名、工厂号、采购、卡号…", "Search HB, colour, factory, buyer, card…"), state.collQ)}
    </div>
    ${body}`;

  $$("#collSub [data-csub]", v).forEach(b => b.onclick = () => { state.collSub = b.dataset.csub; render(); });
  bindSearch($("#collQ", v), val => { if (val === state.collQ) return; const pos = $("#collQ").selectionStart; state.collQ = val; draw(); refocus("#collQ", pos); });
  $$("[data-openm]", v).forEach(a => a.onclick = e => { e.preventDefault(); openMaster(a.dataset.openm); });
  $$("[data-gosmp]", v).forEach(a => a.onclick = e => { e.preventDefault(); state.mTab = "samples"; state.smpFty = a.dataset.gosmp; state.smpSt = "all"; render(); });
  $$("[data-adopt]", v).forEach(b => b.onclick = () => { const [mid, tr, sys, code] = b.dataset.adopt.split("|"); adoptDraftCard(mid, tr, sys, code); });
  $$("[data-gosup]", v).forEach(b => b.onclick = () => { state.supId = b.dataset.gosup; go("sup", { link: true }); });
  $$("[data-supppt]", v).forEach(b => b.onclick = () => exportSupplierPPT(b.dataset.supppt));
  if ($("#collXlsx", v)) $("#collXlsx", v).onclick = () => exportCollectionXlsx();
}

async function adoptDraftCard(mid, track, sys, code) {
  const cur = state.master[mid]; if (!cur) return;
  const ok = await confirmBox(L(
    `把草案建议号 <b>${esc(codeLab(sys, code))}</b> 挂为 <b>${esc(cur.hb)} ${esc(cur.nameZh)}</b> 的「${esc(trackTL(track))}」待确认卡号？<br><span class="muted">挂上后仍需 QA 对照公司实体色卡确认。</span>`,
    `Attach draft suggestion <b>${esc(codeLab(sys, code))}</b> to <b>${esc(cur.hb)} ${esc(cur.nameEn)}</b> (${esc(trackTL(track))}) as Pending QA?`
  ), L("采纳为待确认", "Adopt Draft"));
  if (!ok) return;
  const d = normalizeApps(clone(cur)); d.refs = d.refs || {};
  d.refs[track] = { system: TRACK_STORE[track], code, status: "candidate", alt: [], source: "12/09 采购收集草案采纳 " + today() };
  withHistory(d, histEntry(L("采纳草案卡号", "Adopt Draft Card"), `${trackTL(track)} ${codeLab(sys, code)}（${L("待确认", "Pending QA")}）`));
  await saveMasterNow(mid, d);
  toast(L("已挂为待确认：", "Attached as Pending QA: ") + codeLab(sys, code));
}

function masterCollectionBlockHTML(m) {
  if (!COLL) return "";
  const bt = COLL.draftSuggestions[m.hb] || {};
  const rows = COLL.rows.filter(r => r.hb === m.hb && (r.matRaw || r.canComplyRaw || r.codeRaw));
  const drafts = TRACKS.map(tr => [tr, bt[tr]]).filter(([, x]) => x && (x.status === "draft_pending" || x.status === "cross_system_only"));
  if (!rows.length && !drafts.length) return "";
  return `<div class="sec"><h4>${L("①b 采购收集反馈与草案建议（12/09 汇总）", "①b Purchasing Survey & Draft Suggestions (12/09)")}</h4>
    ${drafts.map(([tr, info]) => {
      const sug = info.suggested;
      if (info.status === "draft_pending" && sug) {
        const canAdopt = !state.ro && !(m.refs && m.refs[tr]);
        return `<div class="notice" style="margin-bottom:8px;align-items:center"><div style="flex:1"><b>${esc(trackTL(tr))}</b> · <span class="tag badge-draft">${L("草案 · 待定", "Draft · Pending")}</span> <span class="refp cand"><i style="background:${sug.hex || "#ccc"}"></i>${esc(sug.display)}</span><br><span class="small muted">${L("依据工厂：", "Factories: ")}${esc(sug.factories.map(f => f.factoryCode).join(", "))}</span></div>${canAdopt ? `<button type="button" class="btn sm" data-adopt="${m.id}|${tr}|${esc(sug.sys)}|${esc(sug.code)}">${L("采纳为待确认", "Adopt Draft")}</button>` : ""}</div>`;
      }
      return `<div class="notice" style="margin-bottom:8px"><div><b>${esc(trackTL(tr))}</b> · <span class="tag cand">${L("跨体系提示", "Cross-Sys Hint")}</span><br><span class="small">${info.crossHints.map(h => esc(`${h.factoryCode}: ${h.reportedDisplay}`) + (h.nearestExpected ? esc(` → ${L("近", "near")} ${h.nearestExpected.sys} ${h.nearestExpected.code} (ΔE ${h.nearestExpected.dE})`) : "")).join("；")}</span></div></div>`;
    }).join("")}
    ${rows.length ? `<div style="overflow:auto;max-height:220px;border:1px solid var(--line);border-radius:8px"><table class="t" style="font-size:12px">
      <tr><th>${L("工厂", "Factory")}</th><th>${L("材质", "Material")}</th><th>${L("上报色号 / 状态", "Reported Card / Status")}</th><th>${L("配合度", "Comply")}</th></tr>
      ${rows.map(r => `<tr>
        <td><b class="mono">${esc(r.factoryCode)}</b><br><span class="muted">${esc(r.buyer)}</span></td>
        <td>${esc(r.matRaw || "—")}</td>
        <td>${r.inCatalog ? `<span class="refp"><i style="background:${r.hex || "#ccc"}"></i>${esc(r.display)}</span>` : esc(r.codeRaw || "—")}${r.crossSystem ? ` <span class="tag cand">${L("跨体系", "Cross-Sys")}</span>` : ""}${r.needsSample ? ` <span class="tag warn">${L("需寄色样", "Needs Sample")}</span>` : ""}</td>
        <td>${complyBadge(r.canComply, r.canComplyRaw)}</td>
      </tr>`).join("")}
    </table></div>` : ""}
  </div>`;
}
function bindMasterCollectionBlock(el, mid) {
  $$("[data-adopt]", el).forEach(b => b.onclick = () => { const [mId, tr, sys, code] = b.dataset.adopt.split("|"); adoptDraftCard(mId, tr, sys, code); });
}
