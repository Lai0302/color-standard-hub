/* ===== 02 reference library: RAL K7 2019（金属）· PANTONE C / U（塑料）· PANTONE FHI TPG / TCX（布料） ===== */
function refFilter(sys, q, fam, sort) {
  let list = REF[sys];
  if (fam && fam !== "all") list = list.filter(r => r.fam === fam);
  q = String(q || "").trim().toLowerCase().replace(/^(ral|pantone)\s*/, "").replace(/\s*(tpg|tcx|c|u)$/, "");
  if (q) {
    const alias = new Map();
    mList().forEach(m => TRACKS.forEach(tr => { const x = m.refs && m.refs[tr]; if (!x) return; [x.code].concat(x.altNote ? [] : (x.alt || [])).forEach(c => { const k = refKeyOf(TRACK_SYS[tr], c); alias.set(k, (alias.get(k) || "") + " " + [m.hb, m.nameZh, m.nameEn].join(" ").toLowerCase()); }); }));
    list = list.filter(r => r.code.toLowerCase().includes(q) || r.en.toLowerCase().includes(q) || (r.zh && r.zh.includes(q)) || r.hex.toLowerCase().includes(q) || (alias.get(r.key) || "").includes(q));
  }
  if (sort === "hue") list = list.slice().sort((a, b) => (a.fam === b.fam ? 0 : HUES.findIndex(h => h[0] === a.fam) - HUES.findIndex(h => h[0] === b.fam)) || a.lch[2] - b.lch[2] || b.lch[0] - a.lch[0]);
  else if (sort === "light") list = list.slice().sort((a, b) => b.lch[0] - a.lch[0]);
  return list;
}
/* material-first filter: product type → which physical card applies; material → company colours already used for it */
const trackOfType = t => trackFor(t);
const SYS_OF_TYPE = { metal: ["RAL"], plastic: ["PMC", "PMU"], textile: ["FHI"] };
const CARD_OF_TYPE = { metal: "RAL K7", plastic: "PANTONE C / U", textile: "PANTONE TCX" };
function matParts() { if (!state.refMat) return null; const [type, mat] = state.refMat.split(":"); const t = stdType(type); if (!t) return null; return { type, mat, t, matLabel: mat === "*" ? L("全部" + typeL(type), "All " + typeL(type)) : optLabelL(type, "materials", mat, optLabel(t.materials, mat)) }; }
function masterForType(type) { return mList().filter(m => m.status !== "retired" && typeHasCard(m, type)); }
function usedForMat(type, mat) { const ids = new Set(); Object.values(state.suppliers).forEach(s => (s.items || []).forEach(i => { if (i.type === type && (mat === "*" || i.material === mat)) ids.add(i.masterId); })); mList().forEach(m => mApps(m).forEach(a => { const [t, mt] = (a.mat || "").split(":"); if (t === type && (mat === "*" || mt === mat)) ids.add(m.id); })); return ids; }
function matSelectHTML(id, val, allLabel) {
  return `<select class="f" id="${id}" style="width:auto;min-width:170px" title="${L("先选产品材质，系统会切换到对应的实体色卡", "Select material first to auto-switch card system")}">
    <option value="">${esc(allLabel || L("产品材质：全部", "Material: All"))}</option>
    ${TYPES.map(k => { const t = stdType(k); if (!t) return ""; return `<optgroup label="${esc(typeL(k) + "（" + (CARD_OF_TYPE[k] || "") + "）")}"><option value="${k}:*" ${val === k + ":*" ? "selected" : ""}>${esc(typeL(k))} · ${L("全部", "All")}</option>${t.materials.map(([mk, ml]) => `<option value="${k}:${mk}" ${val === k + ":" + mk ? "selected" : ""}>${esc(typeL(k))} · ${esc(optLabelL(k, "materials", mk, ml))}</option>`).join("")}</optgroup>`; }).join("")}
  </select>`;
}
function chipHTML(r, opts) {
  const inM = masterByRef(r.sys, r.code)[0];
  const pin = state.compare.includes(r.key);
  return `<button type="button" class="chip" data-ref="${r.key}" title="${esc(refLabel(r) + " " + refName(r))}">
    <span class="sw" style="background:${r.hex}"></span>
    ${inM ? `<span class="flag">${esc(inM.hb)}</span>` : ""}
    ${opts && opts.nopin ? "" : `<span class="pinb ${pin ? "on" : ""}" data-pin="${r.key}" title="${L("加入对比", "Add to compare")}">${pin ? "✓" : "+"}</span>`}
    <span class="lb"><b>${esc(r.sys === "RAL" ? "RAL " + r.code : r.sys === "PMC" ? r.code + " C" : r.sys === "PMU" ? r.code + " U" : r.code)}</b>${r.sys === "PMC" || r.sys === "PMU" ? `<small>PANTONE</small><small class="muted">${r.sys === "PMC" ? L("光面 Coated", "Coated") : L("哑面 Uncoated", "Uncoated")}</small>` : `<small>${esc(isEn() ? (r.en || r.zh) : (r.zh || r.en))}</small>${r.zh && !isEn() ? `<small>${esc(r.en)}</small>` : `<small class="muted">${r.sys === "FHI" ? "TPG · TCX" : esc(r.zh || "")}</small>`}`}</span>
  </button>`;
}
function drawRef(v) {
  const mp = matParts();
  if (mp) { const ok = SYS_OF_TYPE[mp.type] || ["RAL"]; if (!ok.includes(state.refSys)) state.refSys = ok[0]; }
  let list = refFilter(state.refSys, state.refQ, state.refFam, state.refSort);
  if (mp && state.refOnlyMaster) { const tr = SYS_TRACK[state.refSys]; const codes = new Set(masterForType(mp.type).filter(m => m.refs[tr]).map(m => m.refs[tr].code)); list = list.filter(r => codes.has(r.code)); }
  const base = REF[state.refSys];
  const famCount = {}; base.forEach(r => famCount[r.fam] = (famCount[r.fam] || 0) + 1);
  const shown = list.slice(0, state.refLimit);
  const sysBtns = [
    ["RAL", L("RAL K7 · 金属", "RAL K7 · Metal")],
    ["PMC", L("PANTONE C · 塑料光面", "PANTONE C · Gloss")],
    ["PMU", L("PANTONE U · 塑料哑面", "PANTONE U · Matte")],
    ["FHI", L("PANTONE TCX · 布料", "PANTONE TCX · Textile")]
  ];
  const sysNotes = {
    RAL: L("对应实体色卡：RAL CLASSIC K7（2019 版，亮光）单册 213 色，不含 2019 后新增的 RAL 2017 / 9012 / 6039。金属件用这套。", "Physical card: RAL CLASSIC K7 (2019, 213 colours; excludes post-2019 RAL 2017/9012/6039). Used for metal."),
    PMC: L("对应色卡：PANTONE Formula Guide 光面 Coated（C）。塑料件光面、半光用这套；同号的 U 是同一油墨在哑面上的效果。", "Physical card: PANTONE Formula Guide Coated (C). Used for glossy/semi-gloss plastic."),
    PMU: L("对应色卡：PANTONE Formula Guide 哑面 Uncoated（U）。塑料件哑光（≤ 15 GU）、磨砂用这套。", "Physical card: PANTONE Formula Guide Uncoated (U). Used for matte (≤ 15 GU) and frosted plastic."),
    FHI: L("对应实体色卡：PANTONE Fashion, Home + Interiors 指南 FHIP110A（Book 1 + 2）2,625 色 TPG 纸卡，色号与棉布 TCX 一一对应；不含 FHIP110C 增补册。布料用这套。", "Physical card: PANTONE FHIP110A (Book 1+2, 2,625 TPG paper chips matching TCX cotton; excludes FHIP110C supplement). Used for textiles.")
  };
  v.innerHTML = `
  <div class="row" style="margin-bottom:4px">
    <span class="step">${L("① 先定材料", "① Material")}</span>
    ${matSelectHTML("refMat", state.refMat)}
    <span class="step">${L("② 色卡", "② Card")}</span>
    <div class="seg" id="refSys">
      ${sysBtns.map(([k, l]) => `<button type="button" data-sys="${k}" class="${state.refSys === k ? "on" : ""}" ${mp && !(SYS_OF_TYPE[mp.type] || []).includes(k) ? `disabled title="${esc(typeL(mp.type))}${L("不用这套色卡", " does not use this deck")}"` : ""}>${l}<small>${fmtN(SYS[k].count)}</small></button>`).join("")}
    </div>
    ${searchBox("refQ", L("搜色号或色名：7016、19-4052、Navy、烟灰…", "Search code or name: 7016, 19-4052, Navy…"), state.refQ)}
    <select class="f" id="refSort" style="width:auto"><option value="code">${L("按色号排序", "Sort by Code")}</option><option value="hue">${L("按色相排序", "Sort by Hue")}</option><option value="light">${L("按明度排序（浅→深）", "Light → Dark")}</option></select>
  </div>
  ${mp ? matPanelHTML(mp) : ""}
  <p class="sub" style="margin:8px 0 0;${mp ? "display:none" : ""}">${sysNotes[state.refSys]}</p>
  <div class="fams" id="refFams">
    <button type="button" data-fam="all" class="${state.refFam === "all" ? "on" : ""}"><i style="background:conic-gradient(#C8262E,#F0C419,#3E8E4A,#2F5FA8,#6E3B8F,#C8262E)"></i>${L("全部", "All")} <small>${base.length}</small></button>
    ${HUES.map(([k, zh, hx]) => `<button type="button" data-fam="${k}" class="${state.refFam === k ? "on" : ""}"><i style="background:${hx}"></i>${esc(hueL(k))} <small>${famCount[k] || 0}</small></button>`).join("")}
  </div>
  <div class="row" style="margin:-2px 0 10px"><span class="muted small">${L(`显示 ${fmtN(Math.min(list.length, state.refLimit))} / ${fmtN(list.length)} 色 · 角标为已入内部标准色库的 HB 色号 · 点 “+” 加入对比（最多 4 个）`, `Showing ${fmtN(Math.min(list.length, state.refLimit))} / ${fmtN(list.length)} · Badge = HB Code · Click "+" to compare (max 4)`)}</span></div>
  ${list.length ? `<div class="chips" id="refGrid">${shown.map(r => chipHTML(r)).join("")}</div>` : `<div class="empty card">${L("没有找到匹配的颜色。可以试试只输入色号数字，例如 “7016” 或 “4052”。", "No matching colours found. Try digits only, e.g. '7016' or '4052'.")}</div>`}
  ${list.length > state.refLimit ? `<div class="more"><button class="btn" id="refMore" type="button">${L(`再显示 ${Math.min(240, list.length - state.refLimit)} 色`, `Show ${Math.min(240, list.length - state.refLimit)} more`)}</button></div>` : ""}`;
  $("#refSort").value = state.refSort;
  $$("#refSys [data-sys]").forEach(b => b.onclick = () => { if (b.disabled) return; state.refSys = b.dataset.sys; state.refLimit = 240; render(); });
  $("#refMat").onchange = e => { state.refMat = e.target.value; state.refLimit = 240; if (!state.refMat) state.refOnlyMaster = false; try { localStorage.setItem("hbp-refmat", state.refMat); } catch (er) {} render(); };
  if ($("#refOnlyM")) $("#refOnlyM").onchange = e => { state.refOnlyMaster = e.target.checked; render(); };
  if ($("#refMatFold")) $("#refMatFold").onclick = () => { state.refMatFold = !state.refMatFold; try { localStorage.setItem("hbp-refmatfold", state.refMatFold ? "1" : "0"); } catch (er) {} render(); };
  if ($("#refMatClr")) $("#refMatClr").onclick = () => { state.refMat = ""; state.refOnlyMaster = false; try { localStorage.removeItem("hbp-refmat"); } catch (er) {} render(); };
  $$("#matUsed [data-ref]").forEach(c => c.onclick = () => openRef(c.dataset.ref));
  $$("#refFams [data-fam]").forEach(b => b.onclick = () => { state.refFam = b.dataset.fam; state.refLimit = 240; render(); });
  $("#refSort").onchange = e => { state.refSort = e.target.value; render(); };
  bindSearch($("#refQ"), val => { if (val === state.refQ) return; const pos = $("#refQ").selectionStart; state.refQ = val; state.refLimit = 240; draw(); refocus("#refQ", pos); });
  if ($("#refMore")) $("#refMore").onclick = () => { state.refLimit += 240; render(); };
  bindChips(v);
}
function matPanelHTML(mp) {
  const { type, mat, t, matLabel } = mp, tr = SYS_TRACK[state.refSys] || trackOfType(type), sys = TRACK_SYS[tr];
  const avail = masterForType(type), used = usedForMat(type, mat);
  const usedM = avail.filter(m => used.has(m.id)), rest = avail.filter(m => !used.has(m.id));
  const pill = m => { if (!m.refs[tr]) return ""; const r = refGet(sys, m.refs[tr].code); return `<button type="button" class="pk" data-ref="${r ? r.key : ""}" title="${esc(m.nameZh + " " + m.nameEn)}"><i class="sq" style="background:${r ? r.hex : "#ccc"}"></i><span><b>${esc(m.hb)}</b><small>${esc(trackLabel(m.refs[tr]))}${m.refs[tr].status === "confirmed" ? "" : L(" · 待确认", " · Pending")}</small></span></button>`; };
  const fold = state.refMatFold;
  const foldBtn = `<button class="btn sm" type="button" id="refMatFold" aria-expanded="${fold ? "false" : "true"}" title="${fold ? L("展开材质说明与常用颜色", "Expand") : L("收起，腾出浏览空间", "Collapse")}">${fold ? L("展开 ▾", "Expand ▾") : L("收起 ▴", "Collapse ▴")}</button>`;
  if (fold) return `<div class="card" style="margin:12px 0 4px;padding:8px 12px;border-color:var(--brand-100)">
    <div class="row"><span class="ic ${type}" style="width:26px;height:26px;border-radius:7px;display:grid;place-items:center;font-weight:800;font-size:12px;flex:none">${typeIcL(type)}</span>
      <b>${esc(typeL(type))} · ${esc(matLabel)}</b><span class="tag ${type}">${L("用", "Card:")} ${esc(CARD_OF_TYPE[type])}</span>${stdSigned(type) ? `<span class="tag ok">${L("检验标准 V1.0", "Std V1.0")}</span>` : ""}
      <span class="muted small hide-m">${L(`已用于该材质 ${usedM.length} 色 · 内部标准色库可用 ${avail.length} 色`, `Used ${usedM.length} · Available ${avail.length}`)}</span>
      <span class="sp"></span>
      <label class="small" style="display:inline-flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" id="refOnlyM" ${state.refOnlyMaster ? "checked" : ""}>${L("只看内部标准色库已有的颜色", "Master Library only")}</label>
      ${foldBtn}<button class="btn sm ghost" type="button" id="refMatClr">${L("清除材质", "Clear")}</button></div></div>`;
  return `<div class="card panel" style="margin:12px 0 4px;border-color:var(--brand-100);background:linear-gradient(0deg,#fff,#fff),var(--brand-50)">
    <div class="row" style="align-items:flex-start"><span class="ic ${type}" style="width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-weight:800;flex:none">${typeIcL(type)}</span>
      <div style="flex:1;min-width:0"><b style="font-size:15px">${esc(typeL(type))} · ${esc(matLabel)}</b> <span class="tag ${type}">${L("用", "Card:")} ${esc(CARD_OF_TYPE[type])}</span>${stdSigned(type) ? `<span class="tag ok">${L("检验标准 V1.0", "Std V1.0")}</span>` : ""}
        <div class="small" style="margin-top:4px;color:var(--ink2)">${esc(stdFieldL(type, "basis", t.basis))}; ${t.hasGloss ? L("需定 60° 光泽度（" + t.gloss.map(g => g.gu).join(" / ") + " GU）", "60° Gloss (" + t.gloss.map(g => g.gu).join("/") + " GU)") : L("不测光泽度", "Gloss N/A")}; ${L("色差", "ΔE")} ${esc(t.formula)} ${L("基础", "base")} ≤ ${Number(t.deBase).toFixed(1)}; ${L("光源", "Light")} ${esc((t.light || []).join(" / "))}.${type === "textile" ? L(" 纸卡 TPG 只用于查找，终审用原布剪样。", " TPG paper swatch for lookup only; sign off on fabric swatch.") : ""}</div></div>
      <label class="small" style="display:inline-flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" id="refOnlyM" ${state.refOnlyMaster ? "checked" : ""}>${L("只看内部标准色库已有的颜色", "Master Library only")}</label>
      ${foldBtn}<button class="btn sm ghost" type="button" id="refMatClr">${L("清除材质", "Clear")}</button></div>
    <div id="matUsed" style="margin-top:10px">
      <p class="small muted" style="margin:0 0 6px">${mat === "*" ? L("已在供应商色库中用于" + typeL(type), "Used in supplier libraries for " + typeL(type)) : L("已在供应商色库中用于「" + matLabel + "」", "Used for " + matLabel)}：${usedM.length} ${L("色", "colours")}${usedM.length ? "" : L("（还没有）", " (none yet)")}</p>
      ${usedM.length ? `<div class="pickl" style="max-height:none;margin-bottom:8px">${usedM.map(pill).join("")}</div>` : ""}
      <p class="small muted" style="margin:0 0 6px">${L(`内部标准色库中其他可用于${typeL(type)}的颜色（有 ${SYS[sys].label} 卡号）：${rest.length} 色`, `Other Master colours for ${typeL(type)} (${SYS[sys].label}): ${rest.length}`)}</p>
      ${rest.length ? `<div class="pickl" style="max-height:132px">${rest.map(pill).join("")}</div>` : ""}
    </div>
  </div>`;
}
function bindChips(root) {
  $$("[data-pin]", root).forEach(p => p.onclick = e => { e.stopPropagation(); togglePin(p.dataset.pin); });
  $$(".chip[data-ref]", root).forEach(c => c.onclick = () => openRef(c.dataset.ref));
}
function togglePin(key) {
  const i = state.compare.indexOf(key);
  if (i >= 0) state.compare.splice(i, 1);
  else { if (state.compare.length >= 4) { toast(L("对比栏最多放 4 个颜色", "Compare tray holds up to 4 colours")); return; } state.compare.push(key); }
  render();
}
function drawTray() {
  const t = $("#tray");
  if (!state.compare.length) { t.classList.remove("on"); t.innerHTML = ""; return; }
  t.classList.add("on");
  t.innerHTML = `<span class="small">${L("对比", "Compare")} ${state.compare.length}/4</span>${state.compare.map(k => { const r = REF.map.get(k); return `<i title="${esc(refLabel(r))}" style="background:${r.hex}"></i>`; }).join("")}<button class="btn sm pri" id="cmpGo" type="button">${L("并排对比", "Compare Side-by-Side")}</button><button class="btn sm" id="cmpClr" type="button">${L("清空", "Clear")}</button>`;
  $("#cmpGo").onclick = openCompare; $("#cmpClr").onclick = () => { state.compare = []; render(); };
}
function openCompare() {
  const rs = state.compare.map(k => REF.map.get(k));
  const mat = rs.map(a => rs.map(b => a === b ? "—" : de00(a.lab, b.lab).toFixed(2)));
  openModal(`<div class="dh"><h3>${L("颜色并排对比", "Side-by-Side Colour Comparison")}</h3><button class="x" data-mclose>×</button></div>
  <div class="db"><div class="cmp" style="grid-template-columns:repeat(${rs.length},1fr)">${rs.map(r => `<div class="c"><i style="background:${r.hex}"></i><div><b class="mono">${esc(refLabel(r))}</b><br>${esc(refName(r))}<br><span class="mono small">${r.hex} · ${rgbStr(r.hex)}</span><br><span class="muted small">${esc(officialSrcL(r.sys))}</span></div></div>`).join("")}</div>
  <div class="sec"><h4>${L("色差 ΔE00（按官方 sRGB 换算，仅供参考，不作验收依据）", "Estimated ΔE00 (from official sRGB — for reference only, NOT for QC acceptance)")}</h4>
  <table class="t"><tr><th></th>${rs.map(r => `<th class="mono">${esc(refLabel(r))}</th>`).join("")}</tr>${rs.map((r, i) => `<tr><th class="mono">${esc(refLabel(r))}</th>${mat[i].map(x => `<td class="mono">${x}</td>`).join("")}</tr>`).join("")}</table></div></div>
  <div class="df"><button class="btn" data-mclose>${L("关闭", "Close")}</button></div>`, null, rs.length > 3);
}
function openRef(key) {
  const r = REF.map.get(key); if (!r) return;
  const [, ,] = r.lch, rgb = hexToRgb(r.hex);
  const others = ["RAL", "PMC", "FHI"].filter(k => k !== (r.sys === "PMU" ? "PMC" : r.sys));
  const ns = nearest(REF[r.sys], r.lab, 3, r.key);
  const used = masterByRef(r.sys, r.code);
  const nb = arr => `<div class="near">${arr.map(({ x, d }) => `<button type="button" data-ref="${x.key}"><i style="background:${x.hex}"></i><span><b class="mono">${esc(refLabel(x))}</b><br>${esc(isEn() ? (x.en || x.zh) : (x.zh || x.en))}<br><span class="muted">ΔE00 ≈ ${d.toFixed(1)}</span></span></button>`).join("")}</div>`;
  openDrawer(`<div class="dh"><h3>${esc(refLabel(r))}</h3><button class="x" data-close>×</button></div>
  <div class="db">
    <div class="bigsw" style="background:${r.hex}"><div class="cardlb"><b>${esc(r.sys === "FHI" ? r.code + " TPG" : refLabel(r))}</b><span class="muted small">${esc({ RAL: "RAL CLASSIC K7 2019", PMC: "PANTONE Formula Guide Coated", PMU: "PANTONE Formula Guide Uncoated", FHI: "PANTONE FHIP110A" }[r.sys])} · ${L("屏幕仅供参考", "Screen Ref Only")}</span></div></div>
    <dl class="dl">
      <dt>${L("色名", "Name")}</dt><dd>${esc(refName(r)) || "—"}</dd>
      <dt>${L("色卡", "Deck")}</dt><dd>${{
        RAL: L("RAL CLASSIC K7（2019 版）· 亮光", "RAL CLASSIC K7 (2019) · Gloss"),
        PMC: L("PANTONE Formula Guide · 光面 Coated", "PANTONE Formula Guide · Coated (Gloss)"),
        PMU: L("PANTONE Formula Guide · 哑面 Uncoated", "PANTONE Formula Guide · Uncoated (Matte)"),
        FHI: L("PANTONE FHI 色彩指南 FHIP110A · 纸卡 TPG<br><span class='muted small'>棉布版同号为 " + esc(r.code) + " TCX；布料终审须用原布剪样</span>", "PANTONE FHIP110A · TPG Paper<br><span class='muted small'>Matching cotton chip is " + esc(r.code) + " TCX; final approval requires fabric swatch</span>")
      }[r.sys]}</dd>
      <dt>${L("适用材料", "Material")}</dt><dd>${{ RAL: `<span class="tag metal">${L("金属", "Metal")}</span>`, PMC: `<span class="tag plastic">${L("塑料 · 光面", "Plastic · Gloss")}</span>`, PMU: `<span class="tag plastic">${L("塑料 · 哑面 / 磨砂", "Plastic · Matte")}</span>`, FHI: `<span class="tag textile">${L("布料", "Textile")}</span>` }[r.sys]}</dd>
      <dt>${L("官方 HEX / RGB", "Official HEX / RGB")}</dt><dd><b class="mono">${r.hex.toUpperCase()}</b> · <span class="mono">${rgbStr(r.hex)}</span> <span class="tag gray">${esc(officialSrcL(r.sys))}</span><div class="row" style="gap:6px;margin-top:5px"><button type="button" class="cpb" id="rCopyHex">${L("复制 HEX", "Copy HEX")}</button><button type="button" class="cpb" id="rCopyRgb">${L("复制 RGB", "Copy RGB")}</button></div></dd>
      <dt>L* a* b*</dt><dd class="mono">${r.lab.map(x => x.toFixed(1)).join(" / ")} <span class="muted">${L("（官方 sRGB 换算，D65）", "(from official sRGB, D65)")}</span></dd>
      <dt>${L("内部标准色库使用", "In Master Library")}</dt><dd>${used.length ? used.map(m => `<a href="#" data-m="${m.id}">${esc(m.hb)} ${esc(isEn() ? m.nameEn : m.nameZh)}</a>`).join("、") : `<span class="muted">${L("尚未入库", "Not yet added")}</span>`}</dd>
    </dl>
    <div class="sec"><h4>${L("同一套色卡里最接近的颜色", "Nearest in Same Deck")}</h4>${nb(ns)}</div>
    ${others.map(k => `<div class="sec"><h4>${esc(SYS[k].label)} ${L("里最接近的颜色", "Nearest")}</h4>${nb(nearest(REF[k], r.lab, 3))}</div>`).join("")}<p class="muted small" style="margin:6px 0 0">${L("按屏幕 HEX 估算，仅供参考，实物须对实体色卡确认。", "Estimated from screen HEX for reference only; verify against physical cards.")}</p>
  </div>
  <div class="df">
    <button class="btn" id="rPin" type="button">${state.compare.includes(r.key) ? L("移出对比", "Remove Compare") : L("加入对比", "Add to Compare")}</button>
    ${state.ro ? "" : `<button class="btn pri" id="rAdd" type="button">${L("选入内部标准色库", "Add to Master Library")}</button>`}
  </div>`, d => {
    $$(".near [data-ref]", d).forEach(b => b.onclick = () => openRef(b.dataset.ref));
    $$("[data-m]", d).forEach(a => a.onclick = e => { e.preventDefault(); closeDrawer(); openMaster(a.dataset.m); });
    $("#rPin", d).onclick = () => { togglePin(r.key); openRef(r.key); };
    if ($("#rCopyHex", d)) $("#rCopyHex", d).onclick = () => copyText(r.hex.toUpperCase());
    if ($("#rCopyRgb", d)) $("#rCopyRgb", d).onclick = () => copyText(rgbStr(r.hex));
    if ($("#rAdd", d)) $("#rAdd", d).onclick = () => addToMaster(r);
  });
}

/* 选入内部标准色库：直接进入标准新增/查重向导（支持一键并入现有色或新建标准色） */
function addToMaster(r) {
  if (typeof openNewMasterWizard === "function") {
    openNewMasterWizard({ ref: r });
    return;
  }
}

/* 通用：从参考库里挑一个卡号（内部标准色库编辑时使用） */
function pickRef(sys, preQ) {
  return new Promise(res => {
    let q = preQ || "";
    const body = () => { const list = refFilter(sys, q, "all", "code").slice(0, 120); return list.map(r => `<button type="button" class="pk" data-k="${r.key}"><i class="sq" style="background:${r.hex}"></i><span><b>${esc(sys === "FHI" ? r.code : refLabel(r))}</b><small>${esc(isEn() ? (r.en || r.zh) : (r.zh || r.en))}</small></span></button>`).join("") || `<span class="muted">${L("没有匹配", "No matches")}</span>`; };
    openModal(`<div class="dh"><h3>${L("从参考库选", "Pick from")} ${esc(SYS[sys] ? SYS[sys].label : sys)}</h3><button class="x" data-mclose>×</button></div>
    <div class="db">${searchBox("pkQ", L("输入色号或色名", "Search code or name"), q, "max-width:none;margin-bottom:10px")}<div class="pickl" id="pkL" style="max-height:52vh">${body()}</div></div>
    <div class="df"><button class="btn" data-mclose>${L("取消", "Cancel")}</button></div>`, m => {
      const bind = () => $$("#pkL [data-k]", m).forEach(b => b.onclick = () => { closeModal(); res(REF.map.get(b.dataset.k)); });
      bind();
      bindSearch($("#pkQ", m), val => { q = val; $("#pkL", m).innerHTML = body(); bind(); }, 120);
      $("#pkQ", m).focus();
      m.querySelectorAll("[data-mclose]").forEach(b => b.onclick = () => { closeModal(); res(null); });
    });
  });
}
