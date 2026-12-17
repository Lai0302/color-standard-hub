/* ===== 03e colour sample confirmation workflow (无色库供应商：寄色样 → 采购办收样确认 → 厂标) ===== */
const SAMPLE_STATUS_ORDER = ["need_sample", "in_transit", "received", "approved", "redo"];
const samplesList = () => Object.entries(state.samples || {})
  .map(([id, s]) => Object.assign({ id }, s))
  .sort((a, b) => String(a.supplierCode).localeCompare(String(b.supplierCode), "en", { numeric: true }) || String(a.hb).localeCompare(String(b.hb), "en", { numeric: true }));

const samplesPendingCount = () => samplesList().filter(s => s.status !== "approved").length;
const samplesForColor = hb => samplesList().filter(s => s.hb === hb);
const samplesForSupplier = code => samplesList().filter(s => String(s.supplierCode).trim() === String(code).trim());

function sampleStageTag(st) {
  const m = SAMPLE_STATUS_MAP[st] || SAMPLE_STATUS_MAP.need_sample;
  return `<span class="tag ${m.cls}">${esc(isEn() ? m.en : m.zh)}</span>`;
}
function nextSampleNo(SUP-DEMO) {
  const yr = new Date().getFullYear();
  const slug = String(SUP-DEMO || "SUP-DEMO").replace(/[^A-Za-z0-9]+/g, "").toUpperCase() || "SUP-DEMO";
  const prefix = `CS-${yr}-${slug}-`;
  let maxN = 0;
  samplesList().forEach(s => {
    const no = String(s.sampleNo || "");
    if (no.startsWith(prefix)) {
      const n = parseInt(no.slice(prefix.length), 10);
      if (n > maxN) maxN = n;
    }
  });
  return prefix + String(maxN + 1).padStart(3, "0");
}

function drawSamplesTab(v, headHTML) {
  const all = samplesList();
  const counts = Object.fromEntries(SAMPLE_STATUS_ORDER.map(k => [k, all.filter(s => s.status === k).length]));
  const buyers = [...new Set(all.map(s => s.buyer).filter(Boolean))].sort();
  const SUP-DEMO = [...new Set(all.map(s => s.supplierCode).filter(Boolean))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const q = (state.smpQ || "").trim().toLowerCase();

  let list = all;
  if (state.smpSt !== "all") list = list.filter(s => s.status === state.smpSt);
  if (state.smpFty !== "all") list = list.filter(s => s.supplierCode === state.smpFty);
  if (state.smpBuyer !== "all") list = list.filter(s => s.buyer === state.smpBuyer);
  if (q) list = list.filter(s => [s.supplierCode, s.buyer, s.hb, s.nameZh, s.nameEn, s.sampleNo, s.trackingNo, s.reportedCode, s.skus, s.factoryColorZh, s.factoryColorEn].join(" ").toLowerCase().includes(q));

  const quickAct = s => {
    if (state.ro) return `<button type="button" data-smpopen="${s.id}">${L("详情", "View")}</button>`;
    if (s.status === "need_sample" || s.status === "redo") return `<button type="button" class="edit" data-smpstep="${s.id}|send">${L("登记寄出", "Log Shipment")}</button>`;
    if (s.status === "in_transit") return `<button type="button" class="edit" data-smpstep="${s.id}|receive">${L("采购办收样", "Log Receipt")}</button>`;
    if (s.status === "received") return `<button type="button" class="edit" data-smpstep="${s.id}|match">${L("线下对卡判定", "Offline Card Match")}</button><button type="button" class="del" data-smpstep="${s.id}|redo">${L("重寄", "Redo")}</button>`;
    return `<button type="button" data-smpopen="${s.id}">${L("查看", "View")}</button>`;
  };

  v.innerHTML = headHTML + `
    <div class="sample-steps">
      <b>${L("无色卡工厂实物色样闭环（一式三份 + 内部双标记）：", "No-Card Sample Flow (3 Copies + Dual Internal Codes):")}</b>
      <span>1. ${L("剪取/寄送实物色样（一式三份：存档 / 采购QA / 工厂）", "Physical Swatch (3 Copies: Archive / Pur+QA / Factory)")}</span><i>›</i>
      <span>2. ${L("采购办收样登记", "Purchasing Logs Receipt")}</span><i>›</i>
      <span>3. ${L("内部双标记（色样号 + 内部评定实体色卡号）→ 选定电子色卡号（官方 HEX/RGB）", "Dual Codes (Sample No. + Internal Card) → Official Electronic HEX/RGB")}</span><i>›</i>
      <span>4. ${L("自动比对色库（并入现有色 / 新建入库）", "Auto-Compare (Merge / Create New)")}</span>
    </div>
    <div class="row" style="margin-bottom:10px">
      <div class="seg" id="smpStSeg">
        <button type="button" data-sst="all" class="${state.smpSt === "all" ? "on" : ""}">${L("全部", "All")}<small>${all.length}</small></button>
        ${SAMPLE_STATUS_ORDER.map(k => `<button type="button" data-sst="${k}" class="${state.smpSt === k ? "on" : ""}">${esc(sampleStL(k))}<small>${counts[k]}</small></button>`).join("")}
      </div>
      <span class="sp"></span>
      ${state.ro ? "" : `<button class="btn pri" type="button" id="smpNew">${L("＋ 发起寄色样", "+ New Sample Request")}</button>`}
      <button class="btn" type="button" id="smpXlsx">${L("导出色样台账 Excel", "Export Sample Log (.xlsx)")}</button>
    </div>
    <div class="row" style="margin-bottom:10px">
      ${searchBox("smpQ", L("搜工厂号、HB 色号、色样号、快递单号、SKU…", "Search factory, HB, sample no., tracking, SKU…"), state.smpQ)}
      <select class="f" id="smpFty" style="width:auto"><option value="all">${L("全部工厂", "All Factories")} (${SUP-DEMO.length})</option>${SUP-DEMO.map(f => `<option value="${esc(f)}" ${state.smpFty === f ? "selected" : ""}>${esc(f)}</option>`).join("")}</select>
      <select class="f" id="smpBuyer" style="width:auto"><option value="all">${L("全部采购", "All Buyers")}</option>${buyers.map(b => `<option value="${esc(b)}" ${state.smpBuyer === b ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>
    </div>
    <div class="card" style="overflow:auto"><table class="t">
      <tr><th>${L("工厂 / 采购", "Factory / Buyer")}</th><th>${L("公司颜色", "Master Colour")}</th><th class="hide-m">${L("类型 / 填报信息", "Type / Reported")}</th><th>${L("状态 / 一式三份", "Status / 3 Copies")}</th><th>${L("色样号 + 内部色卡号 + 电子色卡", "Sample No. + Internal Card + Digital RGB")}</th><th class="hide-m">${L("采购办确认", "Purchasing Sign-off")}</th><th></th></tr>
      ${list.map(s => {
        const m = (s.matchedMasterId && state.master[s.matchedMasterId]) || (s.masterId ? state.master[s.masterId] : null);
        const dHex = (s.digitalCard && s.digitalCard.hex) || (s.matchedCard && s.matchedCard.hex) || (m ? mWebHex(m) : "#CCCCCC");
        const resInfo = s.resolution ? SAMPLE_RES_MAP[s.resolution] : null;
        const cp = s.copies || null;
        const cpBadge = cp ? `<div class="small muted" style="margin-top:2px">${L("三份：", "3 Copies: ")}${cp.archive ? L("存档✓", "Arc✓") : L("存档✗", "Arc✗")} · ${cp.purchasingQA ? L("采购QA✓", "P&Q✓") : L("采购QA✗", "P&Q✗")} · ${cp.factory ? L("工厂✓", "SUP-DEMO✓") : L("工厂✗", "SUP-DEMO✗")}</div>` : "";
        return `<tr>
          <td><b class="mono">${esc(s.supplierCode)}</b><br><span class="muted small">${esc(s.buyer || "—")}</span></td>
          <td><a href="#" data-openm="${esc(m ? m.id : "")}" data-ohb="${esc(s.hb || "")}" class="row" style="gap:8px;text-decoration:none;color:inherit"><span class="sq" style="background:${dHex};flex:none"></span><span><b class="mono">${esc(s.matchedMasterHb || s.hb)}</b>${!m ? ` <span class="tag gray">${L("待入库", "Not in Master")}</span>` : ""}<br><span class="small">${esc(isEn() ? (s.nameEn || (m && m.nameEn) || "") : (s.nameZh || (m && m.nameZh) || ""))}</span></span></a></td>
          <td class="hide-m small">${esc(typeL(s.productType || "textile"))}${s.reportedCode ? ` · <span class="mono">${esc(s.reportedCode)}</span>` : ""}${s.factoryColorZh || s.factoryColorEn ? `<br><span class="muted">${esc([s.factoryColorZh, s.factoryColorEn].filter(Boolean).join(" / "))}</span>` : ""}</td>
          <td>${sampleStageTag(s.status)}${resInfo ? `<div style="margin-top:3px"><span class="tag ${resInfo.cls}">${esc(sampleResL(s.resolution))}</span></div>` : ""}${cpBadge}${s.reworkNote && s.status === "redo" ? `<div class="small warn-t" style="margin-top:2px">${esc(s.reworkNote)}</div>` : ""}</td>
          <td class="small">${s.sampleNo ? `<div><span class="muted">${L("色样号：", "Sample: ")}</span><b class="mono" style="color:var(--green)">${esc(s.sampleNo)}</b></div>` : `<span class="muted">${L("未签发色样号", "Not issued")}</span>`}${s.matchedCard ? `<div><span class="muted">${L("内部卡号：", "Card: ")}</span><b class="mono">${esc(s.matchedCard.label)}</b></div>` : ""}${s.digitalCard ? `<div><span class="rgbpill">${L("电子色卡 ", "Digital ")}${esc(s.digitalCard.hex)} · ${esc(s.digitalCard.rgb)}</span></div>` : (s.matchedCard ? `<div><span class="rgbpill">${esc(s.matchedCard.hex)} · ${rgbStr(s.matchedCard.hex)}</span></div>` : "")}${s.trackingNo ? `<div class="mono muted">${L("快递：", "Track: ")}${esc(s.trackingNo)}</div>` : ""}</td>
          <td class="hide-m small">${s.confirmedAt ? `${esc(s.confirmedBy || "")}<br><span class="muted mono">${esc(s.confirmedAt)}</span>` : (s.receivedAt ? `<span class="muted">${L("收样：", "Rcvd: ")}${esc(s.receivedAt)}</span>` : "—")}</td>
          <td><div class="acts">${quickAct(s)}<button type="button" data-smpopen="${s.id}">${L("详情", "Detail")}</button></div></td>
        </tr>`;
      }).join("") || `<tr><td colspan="7" class="empty">${L("没有符合条件的色样记录。", "No matching colour sample records.")}</td></tr>`}
    </table></div>`;

  $$("#smpStSeg [data-sst]", v).forEach(b => b.onclick = () => { state.smpSt = b.dataset.sst; render(); });
  $("#smpFty", v).onchange = e => { state.smpFty = e.target.value; render(); };
  $("#smpBuyer", v).onchange = e => { state.smpBuyer = e.target.value; render(); };
  bindSearch($("#smpQ", v), val => { if (val === state.smpQ) return; const pos = $("#smpQ").selectionStart; state.smpQ = val; draw(); refocus("#smpQ", pos); });
  $$("[data-openm]", v).forEach(a => a.onclick = e => { e.preventDefault(); if (a.dataset.openm && state.master[a.dataset.openm]) openMaster(a.dataset.openm); else toast(L(`${a.dataset.ohb || "该颜色"} 尚未进入内部标准色库，收样后可通过「线下对卡判定」新建入库`, `${a.dataset.ohb || "This colour"} is not in Master Library yet; use Offline Card Match after receipt to add it.`)); });
  $$("[data-smpopen]", v).forEach(b => b.onclick = () => openSampleDetail(b.dataset.smpopen));
  $$("[data-smpstep]", v).forEach(b => b.onclick = () => { const [sid, act] = b.dataset.smpstep.split("|"); openSampleStepModal(sid, act); });
  if ($("#smpNew", v)) $("#smpNew", v).onclick = () => openNewSampleModal();
  $("#smpXlsx", v).onclick = () => exportSamplesXlsx();
}

function openNewSampleModal(preset, onCreated) {
  const p = preset || {}, ms = mList().filter(m => m.status !== "retired");
  const f0 = Object.assign({
    supplierCode: p.supplierCode || "",
    buyer: p.buyer || (state.me.role === "purchasing" ? state.me.name : ""),
    masterId: p.masterId || (ms[0] ? ms[0].id : ""),
    productType: p.productType || "textile",
    reportedCode: p.reportedCode || "",
    factoryColorZh: p.factoryColorZh || "",
    skus: p.skus || "",
    note: p.note || ""
  });
  openModal(`<div class="dh"><h3>${L("发起寄色样任务（无色库供应商）", "New Colour Sample Request (No Card Library)")}</h3><button class="x" data-mclose>×</button></div>
  <div class="db">
    <p class="sub" style="margin:0 0 12px">${L("供应商没有对应实体色卡时，由工厂寄色样至采购办确认并签发厂标色样号。", "When a supplier has no standard card library, log a physical sample request for Purchasing Office confirmation.")}</p>
    <div class="form">
      <div><label>${L("供应商 / 工厂代码 *", "Factory Code *")}</label><input class="f mono" id="nsFty" value="${esc(f0.supplierCode)}" placeholder="e.g. 2803"></div>
      <div><label>${L("负责采购", "Buyer / Purchasing")}</label><input class="f" id="nsBuyer" value="${esc(f0.buyer)}" placeholder="e.g. Zoey Lin"></div>
      <div><label>${L("公司标准色 *", "Master Colour *")}</label><select class="f" id="nsMid">${ms.map(m => `<option value="${m.id}" ${m.id === f0.masterId ? "selected" : ""}>${esc(m.hb)} · ${esc(m.nameZh)} ${esc(m.nameEn)}</option>`).join("")}<option value="__new__">${L("＋ 新颜色（尚未在内部标准色库中）", "+ New Colour (Not yet in Master)")}</option></select></div>
      <div><label>${L("产品类型", "Product Type")}</label><select class="f" id="nsType">${TYPES.map(t => `<option value="${t}" ${t === f0.productType ? "selected" : ""}>${esc(typeL(t))}</option>`).join("")}</select></div>
      <div id="nsNewWrap" class="full" style="display:none"><div class="form3">
        <div><label>${L("暂定色号（可选）", "Tentative HB")}</label><input class="f mono" id="nsNewHb" placeholder="${nextNewHb()}"></div>
        <div><label>${L("中文色名 *", "Chinese Name *")}</label><input class="f" id="nsNewZh" placeholder="${L("例如：焦糖棕色", "e.g. 焦糖棕色")}"></div>
        <div><label>${L("英文色名 *", "English Name *")}</label><input class="f" id="nsNewEn" placeholder="e.g. Caramel Brown"></div>
      </div></div>
      <div><label>${L("工厂现有色号 / 叫法", "Factory Ref / Name")}</label><input class="f" id="nsRep" value="${esc(f0.reportedCode)}" placeholder="${L("如：内部色号 / 无", "e.g. Internal code / None")}"></div>
      <div><label>${L("代表 SKU", "Rep. SKU")}</label><input class="f mono" id="nsSku" value="${esc(f0.skus)}"></div>
      <div class="full"><label>${L("备注 / 寄样要求", "Notes / Sample Instructions")}</label><textarea class="f" id="nsNote" rows="2">${esc(f0.note)}</textarea></div>
    </div>
  </div>
  <div class="df"><button class="btn" data-mclose>${L("取消", "Cancel")}</button><button class="btn pri" id="nsOk" type="button">${L("创建寄色样记录", "Create Sample Request")}</button></div>`, md => {
    $("#nsMid", md).onchange = e => { $("#nsNewWrap", md).style.display = e.target.value === "__new__" ? "" : "none"; };
    $("#nsOk", md).onclick = async () => {
      const SUP-DEMO = $("#nsFty", md).value.trim(), midVal = $("#nsMid", md).value;
      if (!SUP-DEMO) { toast(L("请填写工厂代码", "Please enter factory code")); return; }
      let mid = midVal, hb = "", nameZh = "", nameEn = "";
      if (midVal === "__new__") {
        nameZh = $("#nsNewZh", md).value.trim(); nameEn = $("#nsNewEn", md).value.trim();
        if (!nameZh || !nameEn) { toast(L("请填写新颜色的中文名和英文名", "Please enter Chinese & English names for new colour")); return; }
        hb = $("#nsNewHb", md).value.trim() || nextNewHb();
        mid = "";
      } else {
        const m = state.master[midVal]; if (!m) return;
        hb = m.hb; nameZh = m.nameZh; nameEn = m.nameEn;
      }
      const ptype = $("#nsType", md).value;
      const id = uidOf("cs");
      const now = nowISO();
      const doc = {
        supplierCode: SUP-DEMO, buyer: $("#nsBuyer", md).value.trim(),
        masterId: mid, hb, nameZh, nameEn,
        productType: ptype, matRaw: "", skus: $("#nsSku", md).value.trim(),
        factoryColorZh: f0.factoryColorZh, factoryColorEn: "",
        reportedCode: $("#nsRep", md).value.trim(), canComplyRaw: "",
        reason: "no_card_library",
        reasonDetail: L("手动发起：无色卡库供应商寄色样确认", "Manual request: supplier without colour card library"),
        status: "need_sample", sampleNo: "", trackingNo: "", courier: "",
        sentAt: "", receivedAt: "", receivedBy: "", confirmedAt: "", confirmedBy: "", reworkNote: "",
        note: $("#nsNote", md).value.trim(), createdAt: now, updatedAt: now,
        history: [{ at: now, by: whoAmI(), action: L("发起寄色样", "Sample Requested"), detail: `${SUP-DEMO} · ${hb} (${typeL(ptype)})` }]
      };
      await dbSet("samples", id, doc);
      state.samples[id] = doc;
      closeModal(); render();
      toast(L("已发起寄色样：", "Sample request created: ") + `${SUP-DEMO} · ${hb}`);
      if (onCreated) onCreated(id, doc);
    };
  });
}

function openSampleMatchModal(sid) {
  const s = state.samples[sid]; if (!s) return;
  let mode = "card";
  let sys = s.productType === "metal" ? "RAL" : s.productType === "plastic" ? "PMC" : "FHI";
  let cardQ = "";
  let picked = null;
  let sampleNoVal = (s.sampleNo && /^CS-/.test(s.sampleNo)) ? s.sampleNo : nextSampleNo(s.supplierCode);
  const copies = Object.assign({ archive: true, purchasingQA: true, factory: true }, s.copies || {});

  const copiesHTML = () => `<div class="wiz-sec" style="background:#FFFDF5;border-color:#F2DC91">
    <h4><span class="tag cand">${L("一式三份", "3 Copies")}</span>${L("色样号标记 & 实物色样一式三份留存确认（工厂端仅按实物色样操作）", "Sample No. & 3-Copy Physical Swatch Distribution (Factory Follows Physical Sample Only)")}</h4>
    <div class="form" style="margin-bottom:6px">
      <div><label>${L("色样号（内部留档必标）*", "Sample No. (Required for Archive) *")}</label><input class="f mono" id="smSampleNo" value="${esc(sampleNoVal)}"></div>
      <div><label>${L("一式三份去向确认", "3-Copy Distribution Check")}</label>
        <div class="copy-chk">
          <label><input type="checkbox" id="smCpArc" ${copies.archive ? "checked" : ""}>${L("① 公司存档", "① Archive")}</label>
          <label><input type="checkbox" id="smCpPqa" ${copies.purchasingQA ? "checked" : ""}>${L("② 采购 & QA 确认", "② Purchasing & QA")}</label>
          <label><input type="checkbox" id="smCpFty" ${copies.factory ? "checked" : ""}>${L("③ 留给工厂", "③ Factory")}</label>
        </div>
      </div>
    </div>
  </div>`;

  const renderMatch = () => {
    const track = picked ? (SYS_TRACK[picked.sys] || "textile") : (SYS_TRACK[sys] || "textile");
    let hits = picked ? findMasterNearestByLab(picked.lab, track, 5, picked.code) : [];
    if (picked && s.masterId && state.master[s.masterId] && !hits.some(h => h.m.id === s.masterId)) {
      const sm = Object.assign({ id: s.masterId }, state.master[s.masterId]);
      const trRef = sm.refs && sm.refs[track];
      const ch = mTrackHex(sm, track) || mHex(sm);
      hits.push({ m: sm, dE: de00(picked.lab, rgbToLab(hexToRgb(ch))), exact: !!(trRef && trRef.code === picked.code), trackHasCard: !!trRef, trackCardLabel: trRef ? trackLabel(trRef) : "", compareHex: ch });
    }
    const cardList = picked ? "" : refFilter(sys, cardQ, "all", "code").slice(0, 80).map(r => `<button type="button" class="pk" data-smcard="${r.key}"><i class="sq" style="background:${r.hex}"></i><span><b>${esc(sys === "FHI" ? r.code : refLabel(r))}</b><small>${esc(isEn() ? (r.en || r.zh) : (r.zh || r.en))} · ${r.hex}</small></span></button>`).join("") || `<span class="muted small">${L("没有匹配色卡", "No matching card")}</span>`;

    const modeAHTML = `
      <div class="notice brand" style="margin-bottom:12px"><span>${L("内部留档双要求：① 同时标记「色样号」和「内部评定实体色卡号」；② 按实际色样色卡号选出「电子色卡号（官方 sRGB HEX/RGB）」以减少网页端色彩误差。工厂端仅按实物色样操作。", "Internal record requires: ① BOTH Sample No. & internal physical card code; ② Official electronic HEX/RGB from that card to minimise web display drift. Factory follows the physical swatch only.")}</span></div>
      ${copiesHTML()}
      <div class="wiz-sec">
        <h4><span class="tag brand">1</span>${L("内部评定实体色卡号 → 自动选定电子色卡号（官方 HEX / RGB）", "Internal Physical Card Rating → Auto-Select Official Electronic Card (HEX / RGB)")}</h4>
        ${picked ? `<div class="row" style="align-items:center">
          <span class="sq lg" style="background:${picked.hex}"></span>
          <div style="flex:1;min-width:220px">
            <div><span class="muted small">${L("内部评定实体色卡号：", "Internal Physical Card: ")}</span><b class="mono" style="font-size:15px">${esc(refLabel(picked))}</b> <span class="tag gray">${esc(trackTL(track))}</span></div>
            <div style="margin-top:3px"><span class="tag ok">${L("电子色卡号（降低网页误差）", "Official Electronic Card")}</span> <b class="mono">${picked.hex.toUpperCase()}</b> · <span class="mono">${rgbStr(picked.hex)}</span> · <span class="muted small">${esc(officialSrcL(picked.sys))}</span></div>
          </div>
          <button type="button" class="btn sm" id="smChgCard">${L("重新选卡", "Change Card")}</button>
        </div>` : `<div class="row" style="margin-bottom:8px">
          <div class="seg" id="smSys">
            ${[["RAL", "RAL K7 · " + L("金属", "Metal")], ["PMC", "PANTONE C · " + L("塑料光面", "Gloss")], ["PMU", "PANTONE U · " + L("塑料哑面", "Matte")], ["FHI", "PANTONE TCX · " + L("布料", "Textile")]].map(([k, l]) => `<button type="button" data-smsys="${k}" class="${sys === k ? "on" : ""}">${l}</button>`).join("")}
          </div>
          ${searchBox("smCardQ", L("输入内部评定的实体色卡号：19-4005、7016…", "Search rated card code…"), cardQ, "min-width:200px")}
        </div>
        <div class="pickl" id="smCardList" style="max-height:170px">${cardList}</div>`}
      </div>
      ${picked ? `<div class="match-box">
        <h4><span class="tag ok">2</span> ${L("与现有内部标准色库比对结果（CIEDE2000 ΔE00）— 决定并入或新建", "Auto-Comparison vs Existing Master Library (ΔE00) — Merge or Create New")}</h4>
        <p class="small muted" style="margin:0 0 6px">${L("左块为内部评定电子色卡色，右块为现有内部标准标准色。若同色或 ΔE00 ≤ 2.5，点击「并入此标准色并结案」；若现有色库无合适颜色，点击下方「新建标准色入库」。系统会同步保存「色样号 + 内部色卡号 + 电子色卡号」。", "Left = matched electronic sRGB, Right = existing Master colour. Both Sample No., Internal Card Code & Electronic HEX/RGB will be saved.")}</p>
        ${hits.map(h => {
          const cls = h.exact ? "exact" : (h.dE <= 2.5 ? "near" : "");
          const badge = h.exact ? `<span class="tag ok">${L("精确同号", "Exact Card")}</span>` : (h.dE <= 2.5 ? `<span class="tag cand">${L("高度接近 ΔE " + h.dE.toFixed(2), "Very Close ΔE " + h.dE.toFixed(2))}</span>` : (h.dE <= 5 ? `<span class="tag gray">${L("相近 ΔE " + h.dE.toFixed(2), "Close ΔE " + h.dE.toFixed(2))}</span>` : `<span class="tag gray">ΔE ${h.dE.toFixed(2)}</span>`));
          return `<div class="match-hit ${cls}">
            <span class="pair"><i style="background:${picked.hex}"></i><i style="background:${h.compareHex}"></i></span>
            <div class="info">
              <div><b class="mono">${esc(h.m.hb)}</b> ${esc(isEn() ? h.m.nameEn : h.m.nameZh)} <span class="muted small">${esc(isEn() ? h.m.nameZh : h.m.nameEn)}</span> ${badge}</div>
              <div class="small muted">${h.trackHasCard ? `${L("该轨道已有：", "Track has: ")}<b class="mono">${esc(h.trackCardLabel)}</b>` : L("该轨道尚无卡号，并入后将自动写入并确认为正式卡号", "Track empty — merging attaches & confirms this card")}</div>
            </div>
            <button type="button" class="btn sm ${h.exact || h.dE <= 2.5 ? "pri" : ""}" data-smmerge="${h.m.id}">${L("并入此标准色并结案", "Merge & Close")}</button>
          </div>`;
        }).join("")}
        <div class="row" style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--brand-200)">
          <div style="flex:1;min-width:200px"><b style="color:var(--brand-d)">${L("现有内部标准色库没有合适匹配？", "No suitable match in existing Master Library?")}</b><div class="small muted">${L("点击右侧按钮，自动带入该实体色卡号与电子色卡 HEX/RGB，新建标准色并同时保存色样号 + 内部色卡号。", "Launch New Colour Wizard pre-filled with this card & official electronic HEX/RGB, then save dual codes back to this sample.")}</div></div>
          <button type="button" class="btn pri" id="smCreateNew">${L("现有库无匹配 → 新建标准色入库", "No Match → Create New Master Colour")}</button>
        </div>
      </div>` : ""}`;

    const modeBHTML = `
      <div class="notice" style="margin-bottom:12px"><span>${L("仅当实物色样在线下确实无法评定出任何对应实体色卡号时使用。保留色样一式三份（存档 / 采购QA / 工厂）并签发 CS 厂标色样号。", "Fallback when no physical RAL/PANTONE card can be assigned. Keep 3 physical copies (Archive / Pur+QA / Factory) and issue CS Sample No.")}</span></div>
      ${copiesHTML()}
      <div class="form">
        <div><label>${L("采购办确认日期", "Approved Date")}</label><input class="f" type="date" id="smCsDt" value="${esc(today())}"></div>
        <div><label>${L("确认人", "Approved By")}</label><input class="f" id="smCsBy" value="${esc(whoAmI())}"></div>
        <div class="full"><label>${L("确认备注", "Approval Note")}</label><input class="f" id="smCsNt" value="${esc(s.note || "")}"></div>
      </div>`;

    openModal(`<div class="dh"><h3>${L("③ 线下对卡与内部双标记判定", "③ Offline Card Match & Dual-Code Sign-off")} · ${esc(s.supplierCode)} ${esc(s.hb)} ${esc(isEn() ? (s.nameEn || "") : (s.nameZh || ""))}</h3><button class="x" data-mclose>×</button></div>
    <div class="db">
      <div class="row" style="margin-bottom:10px">
        <div class="seg" id="smMode">
          <button type="button" data-smm="card" class="${mode === "card" ? "on" : ""}">${L("A. 内部评定色卡号 + 电子色卡（并入 / 新建）", "A. Rate Physical Card + Digital HEX/RGB")}</button>
          <button type="button" data-smm="cs" class="${mode === "cs" ? "on" : ""}">${L("B. 无法评定色卡号（仅签发 CS 色样号）", "B. No Card Match (CS Sample No. Only)")}</button>
        </div>
        <span class="sp"></span>
        <span class="small muted">${L("来样：", "Sample: ")}${esc(typeL(s.productType || "textile"))}${s.reportedCode ? " · " + esc(s.reportedCode) : ""}</span>
      </div>
      ${mode === "card" ? modeAHTML : modeBHTML}
    </div>
    <div class="df">
      <button class="btn" data-mclose>${L("取消", "Cancel")}</button>
      <span class="sp"></span>
      ${mode === "cs" ? `<button class="btn pri" type="button" id="smCsOk">${L("确认通过并签发 CS 色样号", "Approve & Issue CS No.")}</button>` : ""}
    </div>`, md => {
      const grabMeta = () => {
        if ($("#smSampleNo", md)) sampleNoVal = $("#smSampleNo", md).value.trim() || sampleNoVal;
        if ($("#smCpArc", md)) copies.archive = $("#smCpArc", md).checked;
        if ($("#smCpPqa", md)) copies.purchasingQA = $("#smCpPqa", md).checked;
        if ($("#smCpFty", md)) copies.factory = $("#smCpFty", md).checked;
      };
      $$("#smMode [data-smm]", md).forEach(b => b.onclick = () => { grabMeta(); mode = b.dataset.smm; renderMatch(); });
      if ($("#smChgCard", md)) $("#smChgCard", md).onclick = () => { grabMeta(); picked = null; renderMatch(); };
      $$("#smSys [data-smsys]", md).forEach(b => b.onclick = () => { grabMeta(); sys = b.dataset.smsys; cardQ = ""; renderMatch(); });
      if ($("#smCardQ", md)) bindSearch($("#smCardQ", md), val => {
        cardQ = val;
        const list = refFilter(sys, cardQ, "all", "code").slice(0, 80);
        $("#smCardList", md).innerHTML = list.map(r => `<button type="button" class="pk" data-smcard="${r.key}"><i class="sq" style="background:${r.hex}"></i><span><b>${esc(sys === "FHI" ? r.code : refLabel(r))}</b><small>${esc(isEn() ? (r.en || r.zh) : (r.zh || r.en))} · ${r.hex}</small></span></button>`).join("") || `<span class="muted small">${L("没有匹配色卡", "No matching card")}</span>`;
        $$("[data-smcard]", md).forEach(b => b.onclick = () => { grabMeta(); picked = REF.map.get(b.dataset.smcard); renderMatch(); });
      }, 120);
      $$("[data-smcard]", md).forEach(b => b.onclick = () => { grabMeta(); picked = REF.map.get(b.dataset.smcard); renderMatch(); });

      $$("[data-smmerge]", md).forEach(b => b.onclick = async () => {
        grabMeta();
        if (!sampleNoVal) { toast(L("请填写色样号（如 CS-2026-2803-001）", "Please enter Sample No.")); return; }
        const mid = b.dataset.smmerge, target = state.master[mid];
        if (!target || !picked) return;
        const tr = SYS_TRACK[picked.sys] || "textile";
        const mDoc = normalizeApps(clone(target)); mDoc.refs = mDoc.refs || {};
        const ex = mDoc.refs[tr];
        if (!ex || ex.code !== picked.code || ex.status !== "confirmed") {
          const alt = ex && ex.code && ex.code !== picked.code ? [ex.code].concat(ex.alt || []).filter(x => x !== picked.code) : (ex ? (ex.alt || []) : []);
          mDoc.refs[tr] = { system: TRACK_STORE[tr], code: picked.code, status: "confirmed", confirmedAt: today(), alt, source: L("来样内部评定 ", "Sample internal card ") + `${s.supplierCode} (${sampleNoVal}) · ${today()}` };
          if (mDoc.status === "candidate" && !pendingTracks(mDoc).length) mDoc.status = "approved";
          if (!mDoc.webHexSource) {
            mDoc.webHex = picked.hex.toUpperCase(); mDoc.hex = picked.hex.toUpperCase();
            mDoc.webHexSource = `${refLabel(picked)} · ${officialSrcL(picked.sys)}`;
          }
          withHistory(mDoc, histEntry(L("来样对卡并入", "Sample Card-Match Merge"), `${s.supplierCode} 色样 ${sampleNoVal} / 内部评定 ${refLabel(picked)} → ${trackTL(tr)}`));
          mDoc.updatedAt = nowISO();
          await dbSet("master", mid, mDoc);
          state.master[mid] = mDoc;
        }
        const dHex = picked.hex.toUpperCase();
        const d = clone(s); d.history = d.history || [];
        d.status = "approved";
        d.resolution = "merged_existing";
        d.sampleNo = sampleNoVal;
        d.copies = clone(copies);
        d.matchedCard = { system: TRACK_STORE[tr], sys: picked.sys, code: picked.code, hex: dHex, label: refLabel(picked) };
        d.digitalCard = { hex: dHex, rgb: rgbStr(dHex), source: `${refLabel(picked)} · ${officialSrcL(picked.sys)}` };
        d.matchedMasterId = mid;
        d.matchedMasterHb = mDoc.hb;
        d.confirmedAt = today(); d.confirmedBy = whoAmI(); d.reworkNote = ""; d.updatedAt = nowISO();
        d.history.unshift({ at: nowISO(), by: whoAmI(), action: L("双标记并入现有色库", "Dual-Code Merged"), detail: `${L("色样号", "Sample")} ${d.sampleNo} · ${L("内部卡号", "Card")} ${refLabel(picked)} · ${L("电子色卡", "Digital")} ${dHex} (${rgbStr(dHex)}) → ${mDoc.hb}` });
        await dbSet("samples", sid, d);
        state.samples[sid] = d;
        closeModal(); render();
        if ($("#drawer").classList.contains("on") && $("#drawer").dataset.smpid === sid) openSampleDetail(sid);
        toast(`${L("已完成双标记并入：", "Dual-code merged: ")}${d.sampleNo} / ${refLabel(picked)} → ${mDoc.hb}`);
      });

      if ($("#smCreateNew", md)) $("#smCreateNew", md).onclick = () => {
        grabMeta();
        if (!sampleNoVal) { toast(L("请填写色样号（如 CS-2026-2803-001）", "Please enter Sample No.")); return; }
        if (!picked) return;
        const tr = SYS_TRACK[picked.sys] || "textile";
        const canReuseHb = !state.master[s.masterId] && /^CS-[AB]\d+$/.test(s.hb || "") && !mList().some(x => x.hb === s.hb);
        const snapSampleNo = sampleNoVal, snapCopies = clone(copies), snapPicked = picked;
        closeModal();
        openNewMasterWizard({
          title: L("来样内部定卡 → 新建标准色入库", "Sample Card-Match → Create New Master Colour"),
          ref: snapPicked, lockCard: true, createOnly: true,
          hb: canReuseHb ? s.hb : nextNewHb(),
          nameZh: s.nameZh || s.factoryColorZh || "",
          nameEn: s.nameEn || s.factoryColorEn || "",
          source: L(`工厂 ${s.supplierCode} 色样 ${snapSampleNo} 内部评定 `, `Factory ${s.supplierCode} Sample ${snapSampleNo} `) + today(),
          defaultStatus: "approved",
          note: s.skus ? `色样号 ${snapSampleNo} · 工厂 ${s.supplierCode} · SKU ${s.skus}` : `色样号 ${snapSampleNo} · 工厂 ${s.supplierCode}`,
          onCreated: async (newId, newDoc) => {
            const dHex = snapPicked.hex.toUpperCase();
            const d = clone(state.samples[sid] || s); d.history = d.history || [];
            d.status = "approved";
            d.resolution = "created_new";
            d.sampleNo = snapSampleNo;
            d.copies = snapCopies;
            d.matchedCard = { system: TRACK_STORE[tr], sys: snapPicked.sys, code: snapPicked.code, hex: dHex, label: refLabel(snapPicked) };
            d.digitalCard = { hex: dHex, rgb: rgbStr(dHex), source: `${refLabel(snapPicked)} · ${officialSrcL(snapPicked.sys)}` };
            d.matchedMasterId = newId;
            d.matchedMasterHb = newDoc.hb;
            d.masterId = newId;
            d.confirmedAt = today(); d.confirmedBy = whoAmI(); d.reworkNote = ""; d.updatedAt = nowISO();
            d.history.unshift({ at: nowISO(), by: whoAmI(), action: L("双标记新建标准色", "Dual-Code Created New"), detail: `${L("色样号", "Sample")} ${d.sampleNo} · ${L("内部卡号", "Card")} ${refLabel(snapPicked)} · ${L("电子色卡", "Digital")} ${dHex} → ${L("新建", "Created")} ${newDoc.hb}` });
            await dbSet("samples", sid, d);
            state.samples[sid] = d;
            render();
            if ($("#drawer").classList.contains("on") && $("#drawer").dataset.smpid === sid) openSampleDetail(sid);
            toast(`${L("已新建标准色并完成双标记闭环：", "Created Master & saved dual codes: ")}${newDoc.hb} (${d.sampleNo})`);
          }
        });
      };

      if ($("#smCsOk", md)) $("#smCsOk", md).onclick = async () => {
        grabMeta();
        if (!sampleNoVal) { toast(L("请填写色样标准号", "Please enter Sample Standard No.")); return; }
        const d = clone(s); d.history = d.history || [];
        d.sampleNo = sampleNoVal; d.copies = clone(copies);
        d.confirmedAt = $("#smCsDt", md).value || today(); d.confirmedBy = $("#smCsBy", md).value.trim() || whoAmI();
        d.note = $("#smCsNt", md).value.trim(); d.reworkNote = "";
        d.status = "approved"; d.resolution = "factory_sample_std"; d.updatedAt = nowISO();
        d.history.unshift({ at: nowISO(), by: whoAmI(), action: L("采购办签发 CS 色样号", "Approved (CS Sample No.)"), detail: `${L("色样号：", "Sample No.: ")}${d.sampleNo} (${L("一式三份", "3 Copies")})` });
        await dbSet("samples", sid, d);
        state.samples[sid] = d;
        closeModal(); render();
        if ($("#drawer").classList.contains("on") && $("#drawer").dataset.smpid === sid) openSampleDetail(sid);
        toast(`${s.supplierCode} ${s.hb}：${L("已签发", "Issued")} ${d.sampleNo}`);
      };
    }, true);
  };
  renderMatch();
}

function openSampleStepModal(sid, action) {
  if (action === "match" || action === "approve") { openSampleMatchModal(sid); return; }
  const s = state.samples[sid]; if (!s) return;
  const titles = {
    send: L("登记寄出色样", "Log Sample Shipment"),
    receive: L("采购办收样登记", "Purchasing Office Sample Receipt"),
    approve: L("采购办确认通过（签发色样标准号）", "Approve Sample & Issue Standard No."),
    redo: L("退回重寄色样", "Request Sample Redo")
  };
  const sugNo = s.sampleNo || nextSampleNo(s.supplierCode);
  let fields = "";
  if (action === "send") {
    fields = `<div class="form">
      <div><label>${L("快递单号 *", "Tracking No. *")}</label><input class="f mono" id="ssTrk" value="${esc(s.trackingNo || "")}" placeholder="e.g. SF123456789"></div>
      <div><label>${L("快递公司", "Courier")}</label><input class="f" id="ssCur" value="${esc(s.courier || "")}" placeholder="${L("如：顺丰 / 圆通", "e.g. SF Express")}"></div>
      <div><label>${L("寄出日期", "Shipped Date")}</label><input class="f" type="date" id="ssDt" value="${esc(s.sentAt || today())}"></div>
      <div><label>${L("备注", "Notes")}</label><input class="f" id="ssNt" value="${esc(s.note || "")}"></div>
    </div>`;
  } else if (action === "receive") {
    fields = `<div class="form">
      <div><label>${L("收样日期 *", "Received Date *")}</label><input class="f" type="date" id="ssDt" value="${esc(s.receivedAt || today())}"></div>
      <div><label>${L("采购办收样人 *", "Received By *")}</label><input class="f" id="ssBy" value="${esc(s.receivedBy || state.me.name || "")}" placeholder="${L("姓名", "Name")}"></div>
      <div class="full"><label>${L("来样外观/状态备注", "Receipt Notes")}</label><input class="f" id="ssNt" value="${esc(s.note || "")}" placeholder="${L("如：已收到布样 A4 两块，标签完整", "e.g. Received 2 fabric swatches, intact")}"></div>
    </div>`;
  } else if (action === "approve") {
    fields = `<div class="notice brand" style="margin-bottom:12px"><span>${L("采购办确认通过后，系统签发的色样号将作为该供应商此颜色的生产与验收标准。", "Once approved by Purchasing Office, the issued Sample No. serves as that factory's production & QC standard.")}</span></div>
    <div class="form">
      <div><label>${L("色样标准号 *", "Sample Standard No. *")}</label><input class="f mono" id="ssNo" value="${esc(sugNo)}"></div>
      <div><label>${L("采购办确认日期", "Approved Date")}</label><input class="f" type="date" id="ssDt" value="${esc(today())}"></div>
      <div><label>${L("确认人", "Approved By")}</label><input class="f" id="ssBy" value="${esc(whoAmI())}"></div>
      <div><label>${L("确认备注", "Approval Note")}</label><input class="f" id="ssNt" value="${esc(s.note || "")}"></div>
    </div>`;
  } else {
    fields = `<div class="form">
      <div class="full"><label>${L("退回重寄原因 *", "Redo Reason *")}</label><textarea class="f" id="ssRw" rows="3" placeholder="${L("请说明色差方向或材质问题，如：颜色偏红偏浅，需重打样寄送", "Describe shade/material issue requiring new sample")}">${esc(s.reworkNote || "")}</textarea></div>
    </div>`;
  }
  openModal(`<div class="dh"><h3>${titles[action]} · ${esc(s.supplierCode)} ${esc(s.hb)}</h3><button class="x" data-mclose>×</button></div>
    <div class="db">${fields}</div>
    <div class="df"><button class="btn" data-mclose>${L("取消", "Cancel")}</button><button class="btn ${action === "redo" ? "danger" : "pri"}" id="ssOk" type="button">${L("确认提交", "Submit")}</button></div>`, md => {
    $("#ssOk", md).onclick = async () => {
      const d = clone(s); d.history = d.history || [];
      let actText = "", detail = "";
      if (action === "send") {
        const trk = $("#ssTrk", md).value.trim();
        if (!trk) { toast(L("请填写快递单号", "Please enter tracking number")); return; }
        d.trackingNo = trk; d.courier = $("#ssCur", md).value.trim(); d.sentAt = $("#ssDt", md).value || today(); d.note = $("#ssNt", md).value.trim();
        d.status = "in_transit"; actText = L("登记寄出", "Sample Sent"); detail = `${d.courier ? d.courier + " " : ""}${d.trackingNo}`;
      } else if (action === "receive") {
        const rby = $("#ssBy", md).value.trim();
        if (!rby) { toast(L("请填写收样人", "Please enter receiver name")); return; }
        d.receivedAt = $("#ssDt", md).value || today(); d.receivedBy = rby; d.note = $("#ssNt", md).value.trim();
        d.status = "received"; actText = L("采购办收样", "Received at Purchasing Office"); detail = `${d.receivedBy} · ${d.receivedAt}`;
      } else if (action === "approve") {
        const no = $("#ssNo", md).value.trim();
        if (!no) { toast(L("请填写色样标准号", "Please enter Sample Standard No.")); return; }
        d.sampleNo = no; d.confirmedAt = $("#ssDt", md).value || today(); d.confirmedBy = $("#ssBy", md).value.trim() || whoAmI(); d.note = $("#ssNt", md).value.trim(); d.reworkNote = "";
        d.status = "approved"; actText = L("采购办确认通过", "Approved by Purchasing Office"); detail = `${L("签发色样标准号：", "Issued Sample No.: ")}${d.sampleNo}`;
      } else {
        const rw = $("#ssRw", md).value.trim();
        if (!rw) { toast(L("请填写重寄原因", "Please enter redo reason")); return; }
        d.reworkNote = rw; d.status = "redo"; actText = L("退回重寄", "Redo Requested"); detail = rw;
      }
      d.updatedAt = nowISO();
      d.history.unshift({ at: nowISO(), by: whoAmI(), action: actText, detail });
      await dbSet("samples", sid, d);
      state.samples[sid] = d;
      closeModal(); render();
      if ($("#drawer").classList.contains("on") && $("#drawer").dataset.smpid === sid) openSampleDetail(sid);
      toast(`${s.supplierCode} ${s.hb}：${actText}`);
    };
  });
}

function openSampleDetail(sid) {
  const s = state.samples[sid]; if (!s) return;
  const m = (s.matchedMasterId && state.master[s.matchedMasterId]) || (s.masterId ? state.master[s.masterId] : null);
  const hx = (s.digitalCard && s.digitalCard.hex) || (s.matchedCard && s.matchedCard.hex) || (m ? mWebHex(m) : "#CCCCCC");
  const ro = state.ro;
  const stepDone = idx => {
    const map = { need_sample: 0, redo: 0, in_transit: 1, received: 2, approved: 4 };
    return (map[s.status] || 0) >= idx;
  };
  const resInfo = s.resolution ? SAMPLE_RES_MAP[s.resolution] : null;
  const cp = s.copies || null;
  openDrawer(`<div class="dh"><h3>${esc(s.supplierCode)} · ${esc(s.matchedMasterHb || s.hb)} ${esc(isEn() ? (s.nameEn || "") : (s.nameZh || ""))}</h3>${sampleStageTag(s.status)}<button class="x" data-close>×</button></div>
  <div class="db">
    <div class="bigsw" style="background:${hx};height:100px"><div class="cardlb"><b>${esc(s.sampleNo || s.hb)}</b><span class="small muted">${esc(hx)} · ${rgbStr(hx)} · ${L("电子色卡预览（屏幕参考）", "Electronic Card Preview")}</span></div></div>
    <div class="sample-steps" style="margin-top:12px">
      <span style="${stepDone(1) ? "background:#EEF7EF;color:#2E8B3E;border-color:#B7DFBF" : ""}">① ${L("留样/寄出（一式三份）", "Swatch (3 Copies)")}</span><i>›</i>
      <span style="${stepDone(2) ? "background:#EEF7EF;color:#2E8B3E;border-color:#B7DFBF" : ""}">② ${L("采购办收样", "Received")}</span><i>›</i>
      <span style="${stepDone(4) ? "background:#EEF7EF;color:#2E8B3E;border-color:#B7DFBF" : ""}">③ ${L("双标记 + 电子色卡闭环", "Dual Codes + Digital RGB")}</span>
    </div>
    <dl class="dl">
      <dt>${L("供应商代码", "Factory Code")}</dt><dd class="mono"><b>${esc(s.supplierCode)}</b></dd>
      <dt>${L("负责采购", "Buyer")}</dt><dd>${esc(s.buyer || "—")}</dd>
      <dt>${L("产品类型", "Type")}</dt><dd>${esc(typeL(s.productType || "textile"))} ${s.matRaw ? `<span class="muted">(${esc(s.matRaw)})</span>` : ""}</dd>
      <dt>${L("① 色样号", "① Sample No.")}</dt><dd>${s.sampleNo ? `<b class="mono" style="color:var(--green)">${esc(s.sampleNo)}</b>` : `<span class="muted">${L("确认后签发（CS-YYYY-工厂-序号）", "Issued upon confirmation")}</span>`}</dd>
      <dt>${L("① 内部色卡号", "① Internal Card")}</dt><dd>${s.matchedCard ? `<b class="mono">${esc(s.matchedCard.label)}</b>` : `<span class="muted">${L("待线下对照实体色卡评定", "Pending offline physical card rating")}</span>`}${m ? ` → <a href="#" id="smpGoMaster">${esc(m.hb)} ${esc(isEn() ? m.nameEn : m.nameZh)}</a>` : ""}</dd>
      <dt>${L("② 电子色卡号", "② Digital Card")}</dt><dd>${s.digitalCard ? `<b class="mono">${esc(s.digitalCard.hex)}</b> · <span class="mono">${esc(s.digitalCard.rgb)}</span> <span class="tag gray">${esc(s.digitalCard.source || "")}</span><div class="row" style="gap:6px;margin-top:4px"><button type="button" class="cpb" id="smpCopyHex">${L("复制 HEX", "Copy HEX")}</button><button type="button" class="cpb" id="smpCopyRgb">${L("复制 RGB", "Copy RGB")}</button></div>` : `<span class="muted">${L("评定实体色卡号后自动绑定官方 sRGB", "Auto-bound to official sRGB once rated")}</span>`}</dd>
      <dt>${L("一式三份留存", "3 Physical Copies")}</dt><dd>${cp ? `<span class="tag ${cp.archive ? "ok" : "gray"}">${L("存档", "Archive")} ${cp.archive ? "✓" : "—"}</span> <span class="tag ${cp.purchasingQA ? "ok" : "gray"}">${L("采购&QA", "Pur&QA")} ${cp.purchasingQA ? "✓" : "—"}</span> <span class="tag ${cp.factory ? "ok" : "gray"}">${L("工厂执行", "Factory")} ${cp.factory ? "✓" : "—"}</span>` : `<span class="muted">${L("待确认（存档 / 采购QA / 工厂各 1 份）", "Pending (Archive / Pur+QA / Factory)")}</span>`}</dd>
      ${resInfo ? `<dt>${L("入库判定", "Decision")}</dt><dd><span class="tag ${resInfo.cls}">${esc(sampleResL(s.resolution))}</span></dd>` : ""}
      <dt>${L("发起原因", "Reason")}</dt><dd class="small">${esc(s.reasonDetail || "—")}</dd>
      <dt>${L("快递 / 寄出", "Shipment")}</dt><dd class="small">${s.trackingNo ? `<span class="mono">${esc(s.trackingNo)}</span> ${esc(s.courier || "")} · ${esc(s.sentAt || "")}` : "—"}</dd>
      <dt>${L("采购办收样", "Receipt")}</dt><dd class="small">${s.receivedAt ? `${esc(s.receivedBy || "")} · ${esc(s.receivedAt)}` : "—"}</dd>
      <dt>${L("确认闭环", "Confirmation")}</dt><dd class="small">${s.confirmedAt ? `${esc(s.confirmedBy || "")} · ${esc(s.confirmedAt)}` : "—"}</dd>
      ${s.reworkNote ? `<dt>${L("重寄说明", "Redo Note")}</dt><dd class="warn-t small">${esc(s.reworkNote)}</dd>` : ""}
      <dt>${L("代表 SKU", "Rep. SKUs")}</dt><dd class="small">${s.skus ? skuLinksHTML(s.skus) : "—"}</dd>
      ${s.note ? `<dt>${L("备注", "Notes")}</dt><dd class="small">${esc(s.note)}</dd>` : ""}
    </dl>
    <div class="sec"><h4>${L("流转记录", "History")}</h4>${histHTML(s.history, true)}</div>
  </div>
  <div class="df">
    ${!ro && (s.status === "need_sample" || s.status === "redo") ? `<button class="btn pri" type="button" data-sa="send">${L("① 登记寄出", "① Log Shipment")}</button>` : ""}
    ${!ro && s.status === "in_transit" ? `<button class="btn pri" type="button" data-sa="receive">${L("② 采购办收样", "② Log Receipt")}</button>` : ""}
    ${!ro && s.status === "received" ? `<button class="btn danger" type="button" data-sa="redo">${L("退回重寄", "Redo")}</button><button class="btn pri" type="button" data-sa="match">${L("③ 线下对卡与双标记判定", "③ Offline Card Match & Sign-off")}</button>` : ""}
    ${!ro ? `<button class="btn danger" type="button" id="smpDel">${L("删除", "Delete")}</button>` : ""}
  </div>`, el => {
    el.dataset.mid = "";
    el.dataset.smpid = sid;
    if ($("#smpGoMaster", el) && m) $("#smpGoMaster", el).onclick = e => { e.preventDefault(); closeDrawer(); openMaster(m.id); };
    if ($("#smpCopyHex", el) && s.digitalCard) $("#smpCopyHex", el).onclick = () => copyText(s.digitalCard.hex);
    if ($("#smpCopyRgb", el) && s.digitalCard) $("#smpCopyRgb", el).onclick = () => copyText(s.digitalCard.rgb);
    $$("[data-sa]", el).forEach(b => b.onclick = () => openSampleStepModal(sid, b.dataset.sa));
    if ($("#smpDel", el)) $("#smpDel", el).onclick = async () => {
      if (!(await confirmBox(L(`删除 <b>${esc(s.supplierCode)} · ${esc(s.hb)}</b> 的色样记录？`, `Delete sample record for <b>${esc(s.supplierCode)} · ${esc(s.hb)}</b>?`), L("删除", "Delete")))) return;
      await dbDel("samples", sid); delete state.samples[sid]; closeDrawer(); render(); toast(L("已删除", "Deleted"));
    };
  });
}
