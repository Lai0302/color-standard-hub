/* ===== 03b 企业内部颜色标准 V1.0：四项内容（命名规则 · 中英文对照 · 色号标准 · 使用规则） ===== */
const NM = window.__HB_NAMING__ || null;
const NMC = {}, NMSPELL = {};
if (NM) {
  NM.colours.forEach(c => { NMC[c.code] = c; });
  NM.mapping.forEach(m => { NMSPELL[m.raw.toLowerCase()] = m; });
}
const NM_CERT = { "建议定稿": "ok", "需买手确认": "cand", "需对色后定": "warn", "需内容组核实": "brand" };
const nmOf = code => NMC[code] || null;
const nmIsStd = c => c && !String(c.std).startsWith("→");
const nmStdList = () => NM ? NM.colours.filter(nmIsStd) : [];
function nmSpellings(code) { return NM ? NM.mapping.filter(m => m.code === code) : []; }
function nmHaystack(code) { return nmSpellings(code).map(m => m.raw).concat((nmOf(code) || {}).std || "", (nmOf(code) || {}).stdZh || "").join(" "); }
function nmCertTag() { return ""; }
function nmBadge(code) {
  const c = nmOf(code); if (!c) return "";
  if (c.act.startsWith("并入")) return `<span class="muted">${L("已并入", "Merged →")} ${esc(c.std.replace("→ 并入 ", ""))}</span>`;
  if (c.act.startsWith("移出")) return `<span class="muted">${L("已移出（灯光色温）", "Removed (CCT)")}</span>`;
  return "";
}
function nmLiveCard(code) { return mList().find(m => m.hb === code) || null; }
function nmWebHex(c) { const m = c ? nmLiveCard(c.code) : null; return m ? mWebHex(m) : String((c && c.hex) || "#CCCCCC").toUpperCase(); }

/* ---------- 名称检查器 ---------- */
const NM_BASE = NM ? NM.rules.base.map(b => b[0]) : [];
const NM_WL = () => nmStdList().filter(c => String(c.pat).startsWith("④")).map(c => c.std);
function nameCheck(raw) {
  const s = String(raw || "").trim(), out = [], add = (lv, msg) => out.push({ lv, msg });
  if (!s) return { out, verdict: "" };
  const low = s.toLowerCase().replace(/\s+/g, " ");
  const hit = NMSPELL[low];
  const std = nmStdList().find(c => c.std.toLowerCase() === low);
  if (std && s === std.std) return { out: [{ lv: "ok", msg: L(`已是 V1.0 标准名：${std.code} ${std.std} · ${std.stdZh}（${std.famZh}）`, `Valid V1.0 Standard Name: ${std.code} ${std.std} · ${std.stdZh} (${std.fam})`) }], verdict: "ok" };
  if (hit && hit.kind.startsWith("标准写法")) { /* case diff handled below */ }
  else if (hit && hit.std && !hit.std.startsWith("（")) add(hit.kind.startsWith("卖点名") ? "info" : "warn", L(`历史写法：“${hit.raw}” → 标准名 ${hit.std}（${hit.code}）· ${hit.kind}`, `Historical spelling: "${hit.raw}" → Standard: ${hit.std} (${hit.code}) · ${nmKindL(hit.kind)}`));
  else if (hit) add("info", `“${hit.raw}”：${nmKindL(hit.kind)}`);
  if (/\b(high gloss|gloss|glossy|shiny|matt|matte|satin)\b/i.test(s)) add("err", L("含光泽词：High Gloss / Gloss / Shiny / Matt / Satin 不进颜色名，填到“表面效果”字段", "Contains gloss term: move High Gloss / Matt / Satin to Finish field"));
  if (/\bgray\b/i.test(s)) add("err", L("美式拼写 Gray：统一用 Grey", "US spelling 'Gray': use British 'Grey'"));
  if (/\bgalvanized\b/i.test(s)) add("err", L("美式拼写 Galvanized：统一用 Galvanised", "US spelling 'Galvanized': use 'Galvanised'"));
  if (/\bcolor\b/i.test(s)) add("err", L("Color：统一英式拼写 Colour，且标准名不加 Colour 后缀", "Use 'Colour' and omit suffix from standard name"));
  if (/\b(colour|tone|shade)\s*$/i.test(s)) add("err", L("不加 Colour / Tone / Shade 后缀", "Do not append Colour / Tone / Shade"));
  if (/[-/_()（）,，.&+]/.test(s)) add("err", L("不用连字符、斜杠、下划线、括号等标点", "No hyphens, slashes, underscores, or brackets"));
  if (/\d/.test(s)) add("err", L("不写色号或数字（色号写到色卡号字段）", "No card codes or digits inside colour name"));
  if (/\band\b/i.test(s)) add("err", L("“A and B”是多色：主色、副色分别填标准名", "Multi-colour 'A and B': enter primary & secondary separately"));
  if (/[a-z][A-Z]/.test(s)) add("err", L("单词连写（如 CharcoalGrey）：词之间用一个空格", "Joined words (e.g. CharcoalGrey): separate with a single space"));
  if (/\s{2,}/.test(raw)) add("warn", L("词之间只用一个空格", "Use a single space between words"));
  const words = s.split(/\s+/).filter(Boolean);
  if (words.filter(w => w.toLowerCase() !== "and").some(w => w[0] !== w[0].toUpperCase() || (w.length > 1 && w.slice(1) !== w.slice(1).toLowerCase() && !/[a-z][A-Z]/.test(w)))) add("err", L("大小写：每个词首字母大写，其余小写（如 Light Grey）", "Capitalisation: Title Case (e.g. Light Grey)"));
  if (words.length > 3) add("err", L("超过 3 个单词", "Exceeds 3 words"));
  if (/^(pale|deep|soft|medium|mid|bright)\b/i.test(s) && !NM_WL().some(w => w.toLowerCase() === low)) add("err", L("深浅词只用 Light / Dark；中间深浅不加词", "Only use Light / Dark for shades"));
  const T = w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  const ws = words.map(T), isBase = w => NM_BASE.includes(w);
  let pat = "";
  if (ws.length === 1 && isBase(ws[0])) pat = L("① 基础色", "① Base Colour");
  else if (ws.length === 2 && ["Light", "Dark"].includes(ws[0]) && isBase(ws[1])) pat = L("② 深浅 + 基础色", "② Shade + Base");
  else if (ws.length === 2 && isBase(ws[0]) && isBase(ws[1]) && ws[0] !== ws[1]) pat = L("③ 双色相（归 " + ws[1] + " 的色系）", "③ Dual Hue (family: " + ws[1] + ")");
  else if (NM_WL().some(w => w.toLowerCase() === low)) pat = L("④ 专有色名", "④ Whitelisted Name");
  const errs = out.filter(o => o.lv === "err").length;
  if (std) { const i = out.findIndex(o => o.msg.startsWith("大小写") || o.msg.startsWith("Capitalisation")); if (i >= 0) out.splice(i, 1); add("err", L(`大小写不对：标准写法是 ${std.std}（${std.code} · ${std.stdZh}）`, `Wrong case: Standard is ${std.std} (${std.code} · ${std.stdZh})`)); }
  else if (pat && !errs) add("ok", L(`符合规则写法 ${pat}；但还不是 V1.0 标准名，新增需走“新颜色申请”。`, `Matches pattern ${pat}, but not yet in V1.0 standard list.`));
  else if (!pat && !hit) add("err", L("不属于四种合规写法：只能作卖点名（挂到某个标准名下登记），或申请新的专有色名。", "Does not match the 4 standard patterns."));
  return { out, verdict: errs ? "err" : (out.some(o => o.lv === "warn") ? "warn" : "ok") };
}
function suggestName(raw) {
  const s = String(raw || "").trim(); if (!s) return null;
  const T = w => w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w;
  const lowIn = s.toLowerCase().replace(/\s+/g, " ");
  const stdBy = n => nmStdList().find(c => c.std.toLowerCase() === String(n).toLowerCase());
  const res = (name, extra) => { const c = stdBy(name); return Object.assign({ input: s, name, code: c ? c.code : "", zh: c ? c.stdZh : "", isStd: !!c }, extra || {}); };
  const exact = stdBy(lowIn); if (exact) return res(exact.std, { status: s === exact.std ? "ok" : "fixed", note: s === exact.std ? L("已是 V1.0 标准名，可以直接使用。", "Valid V1.0 Standard Name.") : L("只差大小写，已改为标准写法。", "Fixed capitalisation to Standard Name.") });
  const hit = NMSPELL[lowIn];
  if (hit && stdBy(hit.std)) return res(hit.std, { status: hit.kind.startsWith("卖点名") ? "sell" : "fixed", finish: hit.finish || "", note: hit.kind.startsWith("卖点名") ? L(`“${s}”是登记过的卖点名，商品页可以继续显示；颜色字段请填标准名。`, `"${s}" is a registered selling name for PDPs; use Standard Name in colour field.`) : L(`历史写法（${hit.kind}），统一为标准名。`, `Historical spelling (${nmKindL(hit.kind)}) unified to Standard Name.`) });
  if (hit) return { input: s, name: "", status: "none", note: `“${hit.raw}”：${nmKindL(hit.kind)}` };
  let w = s, finish = "", secondary = "";
  const GL = [[/\bhigh\s*gloss\b/i, L("高光", "High Gloss")], [/\bglossy\b/i, L("高光", "High Gloss")], [/\bgloss\b/i, L("高光", "Gloss")], [/\bshiny\b/i, L("高光", "Gloss")], [/\bmatte?\b/i, L("哑光", "Matte")], [/\bsatin\b/i, L("缎面", "Satin")]];
  GL.forEach(([re, f]) => { if (re.test(w)) { finish = finish || f; w = w.replace(re, " "); } });
  w = w.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\bgray\b/gi, "Grey").replace(/\bgalvanized\b/gi, "Galvanised").replace(/\bcolou?r\b/gi, " ").replace(/\b(tone|shade)\b/gi, " ")
       .replace(/\bpale\b/gi, "Light").replace(/\b(deep)\b/gi, "Dark").replace(/\b(medium|mid)\b/gi, " ").replace(/\blt\b/gi, "Light").replace(/\bdk\b/gi, "Dark")
       .replace(/[-/_()（）,，.&+]/g, " ").replace(/\d+/g, " ").replace(/\s+/g, " ").trim();
  const andM = w.match(/^(.*?)\s+and\s+(.*)$/i); if (andM) { w = andM[1].trim(); secondary = andM[2].split(/\s+/).map(T).join(" "); }
  const name = w.split(" ").filter(Boolean).map(T).join(" ");
  if (!name) return { input: s, name: "", status: "none", note: L("去掉光泽词、数字和标点后没有剩下颜色词，请补充颜色。", "No colour term left after stripping modifiers."), finish };
  const c2 = stdBy(name), h2 = NMSPELL[name.toLowerCase()];
  if (c2) return res(c2.std, { status: "fixed", finish, secondary, note: L("已按规则改写，对应 V1.0 标准名。", "Normalised to V1.0 Standard Name.") });
  if (h2 && stdBy(h2.std)) return res(h2.std, { status: h2.kind.startsWith("卖点名") ? "sell" : "fixed", finish, secondary, note: L(`改写后为“${name}”（${h2.kind}），对应标准名。`, `Normalised via "${name}" to Standard Name.`) });
  const ws = name.split(" "), isBase = x => NM_BASE.includes(x);
  const ok = (ws.length === 1 && isBase(ws[0])) || (ws.length === 2 && ["Light", "Dark"].includes(ws[0]) && isBase(ws[1])) || (ws.length === 2 && isBase(ws[0]) && isBase(ws[1]) && ws[0] !== ws[1]);
  if (ok && ws.length <= 3) return { input: s, name, status: "rule", finish, secondary, note: L("写法符合命名规则，但还不是 V1.0 标准名：新颜色请走“新颜色申请”。", "Follows naming pattern, but not in V1.0 standard list yet.") };
  const base = [...ws].reverse().find(isBase);
  const near = base ? nmStdList().filter(c => c.std.split(" ").slice(-1)[0] === base || c.base === base).map(c => c.std) : [];
  return { input: s, name: "", status: "none", finish, secondary, near, note: base ? L("无法自动改成标准名。可对照实物，从同色相的标准名里选：", "Pick from matching hue family:") : L("无法自动改成标准名：名称里没有基础色词。", "Cannot auto-normalise: no base colour term found.") };
}
function fixBoxHTML(f) {
  if (!f) return "";
  const ST = {
    ok: [L("已是标准名", "Standard Name"), "ok"],
    fixed: [L("已改为合规写法", "Normalised"), "ok"],
    sell: [L("卖点名 → 标准名", "Selling → Standard"), "brand"],
    rule: [L("符合规则，待申请", "Valid Pattern, New"), "cand"],
    none: [L("需人工判断", "Manual Review"), "warn"]
  }[f.status];
  const cp = (v, lab) => v ? `<button type="button" class="cpb" data-copy="${esc(v)}">${L("复制", "Copy")}${lab || ""}</button>` : "";
  return `<div class="fixbox" id="nmFix"><span class="tag ${ST[1]} fixst">${ST[0]}</span>
    <div class="fixrow"><span class="lb">${L("你输入的", "Input")}</span><span class="in ${f.status === "ok" ? "okk" : ""}">${esc(f.input)}</span><span></span>
    ${f.name ? `<span class="lb">${L("正确写法", "Standard")}</span><span class="out ${f.status === "rule" ? "cand" : ""}" id="nmFixOut">${esc(f.name)}</span>${cp(f.name)}` : ""}
    ${f.zh ? `<span class="lb">${L("中文名", "Chinese")}</span><span class="sub2">${esc(f.zh)}${f.code ? `<span class="muted small" style="font-weight:400"> · ${esc(f.code)}</span>` : ""}</span>${cp(f.zh)}` : ""}
    ${f.finish ? `<span class="lb">${L("表面效果", "Finish")}</span><span class="sub2">${esc(f.finish)}</span>${cp(f.finish)}` : ""}
    ${f.secondary ? `<span class="lb">${L("副色", "Secondary")}</span><span class="sub2">${esc(f.secondary)}</span>${cp(f.secondary)}` : ""}</div>
    <p class="fixnote">${esc(f.note || "")}${(f.near || []).length ? " " + f.near.map(n => `<button type="button" class="cpb" data-copy="${esc(n)}">${esc(n)}</button>`).join(" ") : ""}</p></div>`;
}
function nameCheckHTML(r, raw) {
  if (!r.out.length) return `<p class="muted small" style="margin:6px 0 0">${L("输入一个英文颜色名，例如 High Gloss White、Antracite、Light Gray、Cappuccino。", "Enter an English colour name, e.g. High Gloss White, Antracite, Light Gray.")}</p>`;
  const ic = { ok: "✓", warn: "!", err: "✕", info: "i" };
  const f = suggestName(raw);
  const issues = r.out.filter(o => !(f && f.status === "ok" && o.lv === "ok"));
  return fixBoxHTML(f) + (f && f.status === "ok" ? "" : `<p class="small muted" style="margin:10px 0 0">${L("按规则逐条检查：", "Rule checks:")}</p><ul class="nmchk">${issues.map(o => `<li class="${o.lv}"><b>${ic[o.lv]}</b><span>${esc(o.msg)}</span></li>`).join("")}</ul>`);
}

/* ---------- 「标准 V1.0」标签页 ---------- */
function stdProgress() {
  const Lst = nmStdList(); let conf = 0, cand = 0, pend = 0;
  Lst.forEach(c => { const m = nmLiveCard(c.code); if (!m) { pend++; return; } const tr = TRACKS.filter(t => m.refs && m.refs[t]); if (tr.length && tr.every(t => m.refs[t].status === "confirmed")) conf++; else cand++; });
  const ok = NM.colours.length, cards = Lst.filter(c => c.cards).length;
  const n = k => Lst.filter(c => c.cards && c.cards[k]).length, codes = { ral: n("ral"), pmc: n("pmc"), pmu: n("pmu"), tcx: n("tcx") };
  return { L: Lst, conf, cand, pend, ok, cards, codes, total: NM.colours.length, notSal: Lst.filter(c => !c.salStd), sells: Lst.reduce((s, c) => s + c.sell.length, 0) };
}
function stdTabHTML() {
  if (!NM) return `<div class="empty card">${L("没有找到 V1.0 标准数据。", "Standard V1.0 data not found.")}</div>`;
  const P = stdProgress(), sec = state.stdSec || "naming";
  const stat = {
    naming: L("4 种写法 · 12 个基础色 · 18 个专有色名", "4 patterns · 12 base terms · 18 whitelisted"),
    dict: L(`${P.L.length} 个标准名 · ${NM.mapping.length} 条写法 · ${P.sells} 个卖点名`, `${P.L.length} std names · ${NM.mapping.length} mappings · ${P.sells} selling`),
    cards: L(`${P.L.length} 色 × 四套：RAL · PANTONE C · PANTONE U · TCX`, `${P.L.length} colours × 4 decks: RAL · C · U · TCX`),
    usage: L(`MDM 新增 ${P.notSal.length} 个标准名 · 含无色库寄色样确认`, `${P.notSal.length} MDM additions · incl. sample confirmation`)
  };
  return `<div class="stdhead card">
      <div><p class="h2" style="margin:0">${L("企业内部颜色标准", "ColorStd Colour Standards")} ${esc(NM.meta.version)} <span class="tag ok">${esc(isEn() ? NM_EN.metaStatus : NM.meta.status)}</span></p>
      <p class="sub" style="margin:4px 0 0">${esc(NM.meta.release)} ${L("起执行", "effective")} · ${L("数据来源：", "Source: ")}${esc(isEn() ? NM_EN.metaSource : NM.meta.source)}</p></div>
      <div class="stdkpi"><span><b>${P.L.length}</b><small>${L("标准色", "Standard")}</small></span><span><b>${P.codes.ral + P.codes.pmc + P.codes.pmu + P.codes.tcx}</b><small>${L("已定色卡号 / 共 " + P.L.length * 4 + " 个", "Confirmed / " + P.L.length * 4)}</small></span><span><b>${NM.mapping.length}</b><small>${L("历史写法", "Mappings")}</small></span><span><b>${P.sells}</b><small>${L("卖点名", "Selling")}</small></span></div>
    </div>
    <div class="pillars" id="stdPil">${NM.pillars.map(p => {
      const ep = isEn() && NM_EN.pillars[p.key];
      const title = ep ? ep.title : p.title;
      const bullets = ep ? ep.bullets : p.bullets;
      return `<button type="button" class="pil ${sec === p.key ? "on" : ""}" data-sec="${p.key}"><span class="pn">${p.n}</span><span class="pb"><b>${esc(title)}</b>${bullets.map(b => `<span class="pl">${esc(b)}</span>`).join("")}<small>${esc(stat[p.key])}</small></span></button>`;
    }).join("")}</div>
    <div id="stdSec">${sec === "dict" ? stdDictHTML() : sec === "cards" ? stdCardsHTML(P) : sec === "usage" ? stdUsageHTML(P) : stdNamingHTML()}</div>`;
}
function stdNamingHTML() {
  const r = NM.rules, wl = nmStdList().filter(c => String(c.pat).startsWith("④"));
  const tbl = (head, rows, cls) => `<div style="overflow:auto"><table class="t ${cls || ""}"><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr>${rows.map(rw => `<tr>${rw.map((v, j) => `<td class="${cls === "fmt" && j === 2 ? "good" : cls === "fmt" && j === 3 ? "bad" : cls === "forb" && j === 1 ? "bad" : cls === "forb" && j === 2 ? "good" : ""}">${esc(v)}</td>`).join("")}</tr>`).join("")}</table></div>`;
  const det = (title, body, open) => `<details class="nmdet" ${open ? "open" : ""}><summary>${esc(title)}</summary><div class="nmbody">${body}</div></details>`;
  const oneLine = isEn() ? NM_EN.rules.oneLine : r.oneLine;
  const patterns = isEn() ? NM_EN.rules.patterns : r.patterns;
  const fmtRows = isEn() ? NM_EN.rules.format : r.format;
  const chList = isEn() ? NM_EN.rules.chinese : r.chinese;
  const sellList = isEn() ? NM_EN.rules.sell : r.sell;
  const specRows = isEn() ? NM_EN.rules.special : r.special;
  const forbRows = isEn() ? NM_EN.rules.forbid : r.forbid;
  const newSteps = isEn() ? NM_EN.rules.newColour : r.newColour;
  const govRows = isEn() ? NM_EN.rules.governance : r.governance;
  return `<div class="card nmcard">
    <div class="oneline">${oneLine.map(x => `<p>${esc(x)}</p>`).join("")}</div>
    <div class="nmgrid">
      <div><h4>${L("标准英文名只允许四种写法", "Four Permitted English Name Patterns")}</h4>${tbl([L("写法", "Pattern"), L("规则", "Rule"), L("示例", "Example")], patterns)}
        <h4 style="margin-top:14px">${L("基础色（12 个）", "Base Colours (12)")}</h4><div class="chips2">${r.base.map(b => `<span class="ch"><b>${esc(b[0])}</b> ${esc(b[1])}</span>`).join("")}</div>
        <h4 style="margin-top:14px">${L("深浅词 · 效果词", "Shade & Effect Modifiers")}</h4><div class="chips2">${r.shade.map(x => `<span class="ch"><b>${esc(x)}</b></span>`).join("")}<span class="muted small" style="align-self:center">｜${L("预留：", "Reserved:")}</span>${r.effect.map(x => `<span class="ch">${esc(x)}</span>`).join("")}</div>
        <h4 style="margin-top:14px">${L("专有色名白名单", "Whitelisted Names")} (${wl.length})</h4><div class="chips2">${wl.map(c => `<button type="button" class="ch link" data-nmopen="${c.code}" title="${esc(c.code)}"><i style="background:${c.hex}"></i><b>${esc(c.std)}</b> ${esc(c.stdZh)}</button>`).join("")}</div>
      </div>
      <div class="chk card"><h4>${L("名称检查器", "Name Checker")}</h4><p class="muted small" style="margin:0 0 8px">${L("按命名规则检查一个英文颜色名，并告诉你它对应哪个标准名。", "Check any English colour name against V1.0 rules.")}</p>
        ${searchBox("nmChk", L("输入颜色名，如 High Gloss White", "Enter colour name, e.g. High Gloss White"), state.nmChk || "", "max-width:none")}
        <div id="nmChkOut">${nameCheckHTML(nameCheck(state.nmChk || ""), state.nmChk || "")}</div>
        <div class="muted small" style="margin-top:10px">${L("试试：", "Try: ")}${["Antracite", "Light Gray", "Matt Black", "Cappuccino", "Grey Green", "CharcoalGrey", "Red and Black"].map(x => `<a href="#" data-try="${esc(x)}">${esc(x)}</a>`).join("、")}</div>
      </div>
    </div>
    ${det(L("书写格式（大小写、拼写、标点、长度）", "Formatting Rules (Case, Spelling, Punctuation, Length)"), tbl([L("项目", "Rule"), L("规定", "Spec"), L("正确", "Valid"), L("错误", "Invalid")], fmtRows, "fmt"), true)}
    ${det(L("标准中文名", "Standard Chinese Names"), `<ul class="nmul">${chList.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`)}
    ${det(L("卖点名（两层命名）", "Selling Names (Two-Tier Naming)"), `<ul class="nmul">${sellList.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`)}
    ${det(L("特殊情况：光泽、金属、灯光、多色、木纹", "Special Cases: Gloss, Metallic, Lighting, Multi-Colour, Wood"), tbl([L("情况", "Case"), L("规定", "Rule")], specRows))}
    ${det(L("禁用写法", "Forbidden Patterns"), tbl([L("类型", "Type"), L("错误示例", "Incorrect"), L("正确做法", "Correct")], forbRows, "forb"))}
    ${det(L("新颜色怎么命名（7 步）", "How to Name a New Colour (7 Steps)"), `<ol class="nmul">${newSteps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>`)}
    ${det(L("管理与变更", "Governance & Change Control"), tbl([L("事项", "Action"), L("提出", "Proposer"), L("批准", "Approver")], govRows))}
    <p class="muted small" style="margin:12px 0 0">${L("完整条文见《", "Full specification: ")}${esc(NM.meta.ruleDoc)}${L("》。", "")}</p>
  </div>`;
}
function stdDictHTML() {
  const q = (state.nmQ || "").trim().toLowerCase(), fam = state.nmFam || "all";
  let Lst = NM.colours.slice();
  const exact = q ? NM.mapping.find(m => m.raw.toLowerCase() === q) : null;
  if (q) Lst = Lst.filter(c => [c.code, c.std, c.stdZh, c.oldEn, c.oldZh, nmWebHex(c)].concat(c.sell, nmSpellings(c.code).map(m => m.raw)).join(" ").toLowerCase().includes(q));
  if (fam !== "all") Lst = Lst.filter(c => c.fam === fam);
  const fams = [...new Set(NM.colours.map(c => c.fam))];
  const others = q ? NM.mapping.filter(m => m.code === "—" && m.raw.toLowerCase().includes(q)) : [];
  return `<div class="card nmcard">
    <div class="row" style="margin-bottom:10px">${searchBox("nmQ", L("搜任意写法：antra、Matt Black、Bordeaux、浅灰…", "Search any spelling: antra, Matt Black, Bordeaux…"), state.nmQ || "")}
      <select class="f" id="nmFam" style="width:auto"><option value="all">${L("全部色系", "All Families")}</option>${fams.map(f => `<option value="${esc(f)}" ${fam === f ? "selected" : ""}>${esc(isEn() ? f : ((NM.colours.find(c => c.fam === f) || {}).famZh || f))}</option>`).join("")}</select>
      <span class="sp"></span><button class="btn" type="button" id="nmXlsx">${L("导出对照表 Excel（含 Web HEX · 给 MDM/内容组）", "Export Bilingual Mapping + Web HEX (.xlsx)")}</button></div>
    ${exact ? `<div class="notice brand" style="margin-bottom:10px">“${esc(exact.raw)}” → <b>${esc(exact.std)}</b> ${esc(exact.zh || "")}${exact.code !== "—" ? `（${esc(exact.code)}）` : ""} · ${esc(nmKindL(exact.kind))}${exact.finish ? " · " + L("表面效果：", "Finish: ") + esc(exact.finish) : ""}</div>` : ""}
    <div style="overflow:auto"><table class="t nmtab"><tr><th>${L("HB 色号", "HB Code")}</th><th>${L("标准英文名", "Standard EN")}</th><th>${L("标准中文名", "Standard ZH")}</th><th>${L("Web HEX（内容组）", "Web HEX (Content)")}</th><th>${L("色系", "Family")}</th><th>${L("卖点名", "Selling Names")}</th><th class="hide-m">${L("历史写法", "Historical Spellings")}</th><th>${L("色卡号", "Card Codes")}</th></tr>
    ${Lst.map(c => { const sp = nmSpellings(c.code).filter(m => !m.kind.startsWith("标准写法") && !m.kind.startsWith("卖点名")); const merged = !nmIsStd(c); const whx = nmWebHex(c);
      return `<tr class="${merged ? "mg" : ""}" data-nmopen="${c.code}"><td class="mono"><span class="sq" style="background:${whx};width:16px;height:16px;margin-right:6px"></span>${esc(c.code)}</td>
      <td><b>${esc(c.std)}</b>${c.oldEn !== c.std && !merged ? `<br><span class="muted small">${L("原", "was")} ${esc(c.oldEn)}</span>` : ""}</td><td>${esc(c.stdZh)}</td>
      <td class="mono small"><span class="hexpill">${esc(whx)}</span></td>
      <td class="small">${esc(isEn() ? c.fam : c.famZh)}</td>
      <td>${c.sell.map(s => `<span class="sellp">${esc(s)}</span>`).join(" ") || '<span class="muted">—</span>'}</td>
      <td class="hide-m small">${sp.length ? sp.slice(0, 6).map(m => `${esc(m.raw)}${m.sku ? `<span class="muted"> ${fmtN(m.sku)}</span>` : ""}`).join("；") + (sp.length > 6 ? ` (+${sp.length - 6})` : "") : '<span class="muted">—</span>'}</td>
      <td class="small mono" style="white-space:nowrap">${c.cards ? [[c.cards.ralHex, c.cards.ral && "RAL " + c.cards.ral], [c.cards.pmcHex, c.cards.pmc && c.cards.pmc + " C"], [c.cards.pmuHex, c.cards.pmu && c.cards.pmu + " U"], [c.cards.tcxHex, c.cards.tcx && c.cards.tcx + " TCX"]].filter(x => x[1]).map(([h, t]) => `<span class="sq" style="background:${h};width:11px;height:11px"></span> ${esc(t)}`).join("<br>") : merged ? `<span class="muted">${esc(c.act)}</span>` : "—"}</td></tr>`; }).join("") || `<tr><td colspan="8" class="muted">${L("没有匹配的颜色。", "No matches.")}</td></tr>`}</table></div>
    ${others.length ? `<h4 style="margin:14px 0 6px">${L("不并入的近似写法", "Excluded Approximate Spellings")}</h4><ul class="nmul">${others.map(m => `<li><b>${esc(m.raw)}</b>${m.sku ? ` · ${fmtN(m.sku)}` : ""}：${esc(m.kind)}</li>`).join("")}</ul>` : ""}
    <p class="muted small" style="margin:10px 0 0">${L("点击任一行查看颜色详情。屏幕颜色与 Web HEX 仅供参考，不可用于打样验收。", "Click any row for details. Screen colours & Web HEX are for reference only.")}</p>
  </div>`;
}
function deStdPanel(k) {
  const t = stdType(k); if (!t) return "";
  const add = v => (+v ? "+" + v : "+0");
  const li = (arr, f) => `<ul>${arr.map(f).join("")}</ul>`;
  const p0 = (t.processes || [])[0], f1 = (t.finishes || [])[1] || (t.finishes || [])[0], g30 = t.hasGloss ? ((t.gloss || []).find(g => g.k === "g30") || (t.gloss || [])[0]) : null;
  const ex = p0 ? suggestDE(k, p0[0], f1 ? f1[0] : "", g30 ? g30.k : "") : null;
  return `<div class="depanel">
    <div class="row" style="margin-bottom:6px"><b style="font-size:15px">${esc(typeL(k))} · ${L("色差标准", "ΔE Tolerance Standard")}</b> <span class="tag ok">${esc(STD().version || "V1.0")} · ${esc(STD().effective || "")}</span><span class="sp"></span>${state.ro ? "" : `<a href="#" id="nmEditStd" class="small">${L("QA 修改数值 →", "Edit in Inspection Std →")}</a>`}</div>
    <p class="formula">${L("允许色差", "Allowed ΔE")} <b>${esc(t.formula || "ΔE00")} ≤ ${L("基础", "Base")} ${t.deBase} + ${L("工艺加值 + 表面加值", "Process + Finish")}${t.hasGloss ? L(" + 光泽加值", " + Gloss") : ""}</b>　·　${L("标准色卡：", "Card: ")}${esc(stdFieldL(k, "basis", t.basis || ""))}</p>
    <div class="degrid">
      <div><h5>${L("工艺加值", "Process Allowance")}</h5>${li(t.processes || [], p => `<li><span>${esc(optLabelL(k, "processes", p[0], p[1]))}</span><span>${add(p[2] || 0)}</span></li>`)}</div>
      <div><h5>${L("表面效果加值", "Finish Allowance")}</h5>${li(t.finishes || [], p => `<li><span>${esc(optLabelL(k, "finishes", p[0], p[1]))}</span><span>${add(p[2] || 0)}</span></li>`)}</div>
      <div><h5>${t.hasGloss ? L("光泽度（60°）档位 · 加值", "60° Gloss Tiers & ΔE") : L("光泽度", "Gloss")}</h5>${t.hasGloss ? li(t.gloss || [], g => `<li><span>${g.gu} GU ± ${g.tol}</span><span>${add(g.add || 0)}</span></li>`) : `<p class="small muted" style="margin:0">${L("布料不测光泽", "N/A for textile")}</p>`}
        <h5 style="margin-top:10px">${L("评定光源", "Illuminants")}</h5><p class="small" style="margin:0">${esc((t.light || []).join(" / "))}</p>
        ${(t.extras || []).length ? `<h5 style="margin-top:10px">${L("附加检验项", "Extra Tests")}</h5><p class="small" style="margin:0">${(t.extras || []).map(e => esc(optLabelL(k, "extras", e[0], e[1]))).join("、")}</p>` : ""}</div>
    </div>
    <p class="small" style="margin:10px 0 0"><span class="muted">${L("检验方法：", "Method: ")}</span>${esc(stdFieldL(k, "method", t.method || ""))}</p>
    ${ex ? `<div class="deex">${L("例：", "Example: ")}${esc(typeL(k))} · ${esc(optLabelL(k, "processes", p0[0], p0[1]))}${f1 ? " · " + esc(optLabelL(k, "finishes", f1[0], f1[1])) : ""}${g30 ? ` · ${g30.gu} GU` : ""} → <b>ΔE00 ≤ ${ex.v}</b></div>` : ""}
  </div>`;
}
function stdCardsHTML(P) {
  const k = TYPES.includes(state.nmType) ? state.nmType : "";
  const cols = k === "metal" ? ["hard"] : k === "plastic" ? ["coated", "uncoated"] : k === "textile" ? ["textile"] : TRACKS;
  const fits = c => { const m = nmLiveCard(c.code); return !!(m && (k ? typeHasCard(m, k) : true)); };
  const Lst = k ? P.L.filter(fits) : P.L;
  const fmtRef = (m, t) => m && m.refs && m.refs[t] ? refPill(m.refs[t], TRACK_SYS[t]) : '<span class="muted">—</span>';
  const pct = n => P.L.length ? Math.round(n / P.L.length * 100) : 0;
  const chip = kk => { const s = stdType(kk); return s ? `<button type="button" data-nmtype="${kk}" class="${k === kk ? "on" : ""}"><span class="ic ${kk}">${typeIcL(kk)}</span><span><b>${esc(typeL(kk))}</b> · ${esc(CARD_OF_TYPE[kk])}<br><span class="small">ΔE00 ${L("基础", "base")} ${s.deBase}${s.hasGloss ? L(" · 定光泽度", " · Gloss") : L(" · 不测光泽", " · No Gloss")}</span></span></button>` : ""; };
  return `<div class="card nmcard">
    <div class="cardsbar"><div><b>${P.L.length}</b><small>${L("标准色", "Standard")}</small></div><div><b>${P.codes.ral}</b><small>${L("RAL（金属）已定", "RAL (Metal)")}</small></div><div><b>${P.codes.pmc}</b><small>${L("PANTONE C/U（塑料）", "C/U (Plastic)")}</small></div><div><b>${P.codes.tcx}</b><small>${L("TCX（布料）", "TCX (Textile)")}</small></div>
      <div class="bar2"><i style="width:${pct(P.conf)}%" class="b1"></i></div></div>
    <h4>${L("按产品类型看：点一下，直接显示色差标准并筛出可用的颜色", "Filter by Product Type (shows ΔE tolerances & usable colours)")}</h4>
    <div class="tyf" id="nmTypes"><button type="button" data-nmtype="" class="${k ? "" : "on"}"><span><b>${L("全部产品类型", "All Product Types")}</b><br><span class="small">${P.L.length} ${L("个标准色", "colours")}</span></span></button>${TYPES.map(chip).join("")}</div>
    ${k ? deStdPanel(k) : `<p class="muted small" style="margin:-4px 0 12px">${L("四套色卡：金属用 RAL CLASSIC K7（2019）；塑料光面用 PANTONE C，哑光（≤ 15 GU）和磨砂用 PANTONE U；布料用 PANTONE TCX（FHIP110A）。点上方产品类型查看色差标准。", "4 decks: RAL K7 (Metal), PANTONE C/U (Plastic), PANTONE TCX (Textile). Click a product type above for tolerances.")}</p>`}
    <div class="row" style="margin-bottom:6px"><h4 style="margin:0">${k ? `${typeL(k)} · ${CARD_OF_TYPE[k]} · ${Lst.length}` : `${L("全部标准色", "All Standard Colours")} ${Lst.length}`}</h4></div>
    <div style="overflow:auto"><table class="t nmtab"><tr><th>${L("HB 色号", "HB Code")}</th><th>${L("标准名", "Standard Name")}</th><th>Web HEX</th>${cols.map(t => `<th>${esc(trackTL(t))}</th>`).join("")}<th>${L("阶段", "Stage")}</th><th class="hide-m">${L("应用记录 · 色差", "Applications · ΔE")}</th></tr>
    ${Lst.map(c => { const m = nmLiveCard(c.code); const st = m ? mStage(m) : "pending"; const apps = (m ? mApps(m) : []).filter(a => !k || appType(a) === k); const whx = nmWebHex(c);
      return `<tr data-nmopen="${c.code}"><td class="mono"><span class="sq" style="background:${m ? mHex(m) : whx};width:16px;height:16px;margin-right:6px"></span>${esc(c.code)}</td><td><b>${esc(c.std)}</b> <span class="muted small">${esc(c.stdZh)}</span></td>
        <td class="mono small"><span class="hexpill">${esc(whx)}</span></td>
        ${cols.map(t => `<td style="white-space:nowrap">${fmtRef(m, t)}</td>`).join("")}<td>${stageTag(st)}</td>
        <td class="hide-m small">${apps.length ? apps.map(a => `${esc(k ? appMatProc(a) : typeL(appType(a)))} ${esc(appDEStd(a))}`).join("；") : '<span class="muted">—</span>'}</td></tr>`; }).join("") || `<tr><td colspan="${cols.length + 5}" class="muted">${L("没有符合条件的标准色。", "No matching colours.")}</td></tr>`}</table></div>
    <p class="muted small" style="margin:10px 0 0">${L("卡号与阶段为平台实时数据；屏幕颜色与 Web HEX 仅供参考，不作验收依据。", "Live platform data. Screen colours & Web HEX are for reference only.")}</p>
  </div>`;
}
function stdUsageHTML(P) {
  const sells = P.L.filter(c => c.sell.length);
  const items = isEn() ? NM_EN.usage : [
    ...NM.usage.slice(0, 3),
    { title: "无色库供应商寄色样确认", status: "采购办确认", body: "供应商没有对应标准色卡时：工厂寄出实体色样 → 采购办收样登记 → 采购办确认（通过 / 退回重寄）→ 签发色样标准号（CS-YYYY-工厂号-序号）作为该厂标准。" },
    NM.usage[3]
  ];
  const extra = [
    `<div class="small" style="margin-top:8px"><b>${L(`不在 Salsify 现有标准值里的 ${P.notSal.length} 个标准名：`, `${P.notSal.length} Standard Names to add in Salsify:`)}</b> ${P.notSal.map(c => `<span class="sellp">${esc(c.std)}</span>`).join(" ")}</div>`,
    `<div class="small" style="margin-top:8px">${sells.map(c => `<span class="sellp" title="${esc(c.code)}">${esc(c.sell.join(" / "))} → <b>${esc(c.std)}</b></span>`).join(" ")}</div>`,
    `<div class="flowmini">${[L("提出", "Propose"), L("查重与命名", "Name"), L("选四套色卡号", "Cards"), L("QA 确认入库", "QA Confirm"), L("封样", "Seal"), L("加入供应商色库", "Supplier")].map((x, i) => `${i ? '<i>›</i>' : ""}<span>${esc(x)}</span>`).join("")}</div>${state.ro ? "" : `<button class="btn sm" type="button" id="nmNew" style="margin-top:8px">${L("＋ 从参考库挑选新颜色", "+ Pick from Reference")}</button>`}`,
    `<div class="flowmini">${[L("无色库供应商", "No Card Library"), L("工厂寄色样", "Factory Sends"), L("采购办收样登记", "Purchasing Receives"), L("采购办确认通过", "Purchasing Approves"), L("签发 CS 色样号作厂标", "Issue CS Sample Std")].map((x, i) => `${i ? '<i>›</i>' : ""}<span>${esc(x)}</span>`).join("")}</div><button class="btn sm" type="button" id="nmSmp" style="margin-top:8px">${L("进入「色样确认」台账 →", "Open Samples Tab →")}</button>`,
    `<div class="muted small" style="margin-top:6px">${L("停用的标准名和 HB 色号不复用；所有修改都留在历史记录里。Web HEX 供内容组网页开发固定使用。", "Retired names & HB codes are never reused; Web HEX is fixed for Content/Dev.")}</div>`
  ];
  return `<div class="card nmcard"><div class="usage">${items.map((u, i) => `<div class="uitem"><span class="pn">${i + 1}</span><div><b>${esc(u.title)}</b> <span class="tag ${i === 3 ? "brand" : "ok"}">${esc(u.status)}</span><p>${esc(u.body)}</p>${extra[i] || ""}</div></div>`).join("")}</div></div>`;
}
function bindStdTab(v) {
  $$("#stdPil [data-sec]", v).forEach(b => b.onclick = () => { state.stdSec = b.dataset.sec; try { localStorage.setItem("hbp-stdsec", state.stdSec); } catch (e) {} render(); });
  $$("[data-nmopen]", v).forEach(b => b.onclick = e => { e.preventDefault(); const code = b.dataset.nmopen, m = nmLiveCard(code); if (m) openMaster(m.id); else openPool(code); });
  if ($("#nmChk", v)) {
    const showChk = val => { state.nmChk = val; $("#nmChkOut").innerHTML = nameCheckHTML(nameCheck(val), val); $$("#nmChkOut [data-copy]").forEach(b => b.onclick = () => copyText(b.dataset.copy)); };
    bindSearch($("#nmChk", v), showChk, 120);
    $$("#nmChkOut [data-copy]", v).forEach(b => b.onclick = () => copyText(b.dataset.copy));
    $$("[data-try]", v).forEach(a => a.onclick = e => { e.preventDefault(); $("#nmChk").value = a.dataset.try; $("#nmChk").closest(".search").classList.add("has"); showChk(a.dataset.try); });
  }
  if ($("#nmQ", v)) {
    bindSearch($("#nmQ", v), val => { if (val === state.nmQ) return; const pos = $("#nmQ").selectionStart; state.nmQ = val; draw(); refocus("#nmQ", pos); });
    $("#nmFam", v).onchange = e => { state.nmFam = e.target.value; render(); };
    $("#nmXlsx", v).onclick = () => exportNamingXlsx();
  }
  $$("#nmTypes [data-nmtype]", v).forEach(b => b.onclick = () => { state.nmType = b.dataset.nmtype; render(); });
  if ($("#nmEditStd", v)) $("#nmEditStd", v).onclick = e => { e.preventDefault(); go("std", { link: true }); };
  if ($("#nmNew", v)) $("#nmNew", v).onclick = () => go("ref", { link: true });
  if ($("#nmSmp", v)) $("#nmSmp", v).onclick = () => { state.mTab = "samples"; render(); };
}

/* ---------- 颜色详情里的「命名」块 ---------- */
function namingBlockHTML(code) {
  const c = nmOf(code); if (!c) return "";
  const sp = nmSpellings(code).filter(m => !m.kind.startsWith("标准写法") && !m.kind.startsWith("卖点名"));
  const head = `<div class="row" style="margin-bottom:2px"><h4 style="margin:0">${L("命名 · 企业内部颜色标准", "Naming · ColorStd Standard")} ${esc(NM.meta.version)}</h4></div>`;
  if (!nmIsStd(c)) return `<div class="sec nmblk">${head}<p style="margin:6px 0 0"><b>${esc(c.act)}</b>：${esc(c.std.replace("→ ", ""))} · ${esc(c.stdZh.replace("→ ", ""))}</p><p class="small muted" style="margin:4px 0 0">${esc(c.why)}</p></div>`;
  return `<div class="sec nmblk">${head}
    <dl class="dl" style="margin:6px 0 0"><dt>${L("标准英文名", "Standard EN")}</dt><dd><b style="font-size:15px">${esc(c.std)}</b> <span class="muted small">${esc(nmPatL(c.pat))}</span></dd>
    <dt>${L("标准中文名", "Standard ZH")}</dt><dd><b>${esc(c.stdZh)}</b>${c.zhnote ? `<br><span class="small muted">${esc(c.zhnote)}</span>` : ""}</dd>
    <dt>${L("色系", "Family")}</dt><dd>${esc(isEn() ? c.fam : c.famZh)}${typeof c.famRate === "number" && c.famRate < 0.95 ? ` <span class="small warn-t">${L(`现有 ${Math.round((1 - c.famRate) * 100)}% 录错色系`, `${Math.round((1 - c.famRate) * 100)}% misclassified in Salsify`)}</span>` : ""}</dd>
    <dt>${L("卖点名", "Selling Names")}</dt><dd>${c.sell.length ? c.sell.map(s => `<span class="sellp">${esc(s)}</span>`).join(" ") : '<span class="muted">—</span>'}</dd>
    <dt>${L("历史写法", "Synonyms")}</dt><dd class="small">${sp.length ? sp.map(m => `${esc(m.raw)}${m.sku ? `<span class="muted"> ${fmtN(m.sku)}</span>` : ""}${m.finish ? `<span class="muted">（${esc(m.finish)}）</span>` : ""}`).join("；") : L("无", "None")}</dd>
    <dt>MDM</dt><dd class="small">${esc(c.mdm || "—")}</dd></dl>
    ${c.why ? `<p class="small muted" style="margin:6px 0 0">${esc(c.why)}</p>` : ""}</div>`;
}

/* ---------- 导出对照表（双语 + Web HEX，给 MDM / 内容组） ---------- */
async function exportNamingXlsx() {
  if (typeof XLSX === "undefined") { toast(L("缺少 Excel 组件", "Excel library missing")); return; }
  const Lst = nmStdList();
  const head = ["HB 色号 / HB Code", "标准英文名 / Standard EN", "标准中文名 / Standard ZH", "Web HEX (内容组 / Content)", "色块（屏幕参考） / Swatch (Screen Ref)", "色系 / Family", "命名写法 / Pattern", "金属 RAL / Metal", "塑料光面 C / Gloss", "塑料哑面 U / Matte", "布料 TCX / Textile", "可保留的卖点名 / Selling Names", "Salsify 现有标准值 / Salsify Now", "MDM 操作 / MDM Action"];
  const rows = Lst.map(c => {
    const whx = nmWebHex(c);
    return [c.code, c.std, c.stdZh, whx, { v: whx, hex: whx }, `${c.famZh} / ${c.fam}`, c.pat, c.cards && c.cards.ral ? "RAL " + c.cards.ral + "（" + c.cards.ralName + "）" : "", c.cards && c.cards.pmc ? "PANTONE " + c.cards.pmc + " C" : "", c.cards && c.cards.pmu ? "PANTONE " + c.cards.pmu + " U" : "", c.cards && c.cards.tcx ? c.cards.tcx + " TCX（" + c.cards.tcxName + "）" : "", c.sell.join("；"), c.salStd || "—", c.mdm];
  });
  const mh = ["历史写法 / Raw Spelling", "SKU 数 / SKUs", "标准英文名 / Standard EN", "标准中文名 / Standard ZH", "HB 色号 / HB Code", "类型 / Type", "表面效果字段 / Finish"];
  const mr = NM.mapping.map(m => [m.raw, m.sku || "", m.std, m.zh, m.code, m.kind, m.finish || ""]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheetFrom(`企业内部颜色标准 ${NM.meta.version} · 中英双语标准名 & Web HEX 清单 / Bilingual Standard Names`, `导出 ${today()} · 共 ${Lst.length} 色 · ${NM.meta.release} 起执行 · 屏幕颜色与 HEX 仅供参考，不作打样验收依据 / Screen colour & HEX for reference only`, head, rows, [12, 18, 14, 18, 16, 16, 18, 28, 22, 22, 26, 28, 16, 36], 4), "标准名与WebHEX Std&HEX");
  XLSX.utils.book_append_sheet(wb, sheetFrom("写法对照表（历史写法 → 标准名） / Synonym Mapping", `导出 ${today()} · 共 ${mr.length} 条 · 屏幕颜色仅供参考 / Screen colour for reference only`, mh, mr, [24, 10, 18, 16, 10, 40, 14], -1), "写法对照表 Mapping");
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  await saveFile(`企业内部颜色标准名对照表_双语含HEX_${NM.meta.version}_${today()}.xlsx`, new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
}
