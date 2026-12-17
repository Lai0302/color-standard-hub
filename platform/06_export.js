/* ===== 06 export: bilingual editable PPT & Excel (双语 · Web HEX · 屏幕仅供参考 · 寄色样标准) ===== */
const PC = { brand: "1E40AF", brandD: "1E3A8A", tint: "FBF2F9", tint2: "F3DDEE", ink: "201A23", ink2: "5D5562", muted: "8C8491", line: "E8E2EA", bg: "F7F5F8", yel: "FFDD11", ora: "F05323", ok: "2E8B3E", cand: "8A6A00", candBg: "FFF6D6" };
const PT = { metal: ["25618F", "E9F1F8"], plastic: ["9A5B00", "FFF3E3"], textile: ["7A2C8E", "F3E9F7"], tbd: ["6E6573", "F1EEF3"] };
const FF = "Microsoft YaHei";
const hx = h => String(h || "#CCCCCC").replace("#", "").toUpperCase();
const TOC_MAX = 48;
const SCREEN_FOOT_BI = "屏幕颜色仅供参考，打样与验收以实体色卡或确认色样为准 / Screen colour for reference only — follow physical cards or approved samples";
const biOpt = (type, grp, key, zhVal) => {
  const enVal = STD_EN.types[type] && STD_EN.types[type][grp] && STD_EN.types[type][grp][key];
  return enVal && enVal !== zhVal ? `${zhVal} / ${enVal}` : (zhVal || "—");
};
const biSampleSt = st => { const x = SAMPLE_STATUS_MAP[st] || {}; return x.zh && x.en ? `${x.zh} / ${x.en}` : (st || ""); };

function linkBox(slide, pres, x, y, w, h, target, tip) {
  slide.addShape(pres.ShapeType.rect, { x, y, w, h, fill: { color: "FFFFFF", transparency: 100 }, line: { color: "FFFFFF", transparency: 100 }, hyperlink: { slide: target, tooltip: tip || "" } });
}
function tocLayout(n) {
  const W = 12.33, H = 5.35, g = 0.14; let best = null;
  for (let c = 2; c <= 10; c++) {
    const r = Math.ceil(n / c), tw = (W - (c - 1) * g) / c; let th = (H - (r - 1) * g) / r;
    th = Math.min(th, tw * 1.05); const score = Math.min(tw, th / 0.85);
    if (!best || score > best.score) best = { c, r, tw, th, g, score };
  }
  return best;
}
function footer(slide, pres, ctx, page, total) {
  slide.addText(`${ctx.footer} · ${SCREEN_FOOT_BI}`, { x: 2.35, y: 7.02, w: 8.6, h: 0.3, fontFace: FF, fontSize: 7.5, color: PC.muted, align: "center", valign: "middle", margin: 0, fit: "shrink" });
  slide.addText(`${page} / ${total}`, { x: 11.83, y: 7.02, w: 1.0, h: 0.3, fontFace: FF, fontSize: 9.5, color: PC.ink2, align: "right", valign: "middle", margin: 0 });
}
function backBtn(slide, pres, target, label) {
  slide.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 6.98, w: 1.75, h: 0.36, fill: { color: PC.tint }, line: { color: PC.tint2, width: 0.75 }, rectRadius: 0.08 });
  slide.addText(label || "← 目录 Contents", { x: 0.5, y: 6.98, w: 1.75, h: 0.36, fontFace: FF, fontSize: 9.5, bold: true, color: PC.brand, align: "center", valign: "middle", margin: 0 });
  linkBox(slide, pres, 0.5, 6.98, 1.75, 0.36, target, "Contents");
}

async function cleanZip(blob) {
  if (typeof JSZip === "undefined") return blob;
  try {
    const src = await JSZip.loadAsync(blob), out = new JSZip(), files = [];
    src.forEach((p, f) => { if (!f.dir) files.push([p, f]); });
    for (const [p, f] of files) out.file(p, await f.async("uint8array"), { createFolders: false });
    return await out.generateAsync({ type: "blob", compression: "DEFLATE", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
  } catch (e) { return blob; }
}

async function buildDeck(ctx) {
  if (typeof PptxGenJS === "undefined") { toast(L("缺少 PPT 组件，无法导出", "PPT component missing")); return null; }
  const pres = new PptxGenJS(); pres.layout = "LAYOUT_WIDE"; pres.author = "QE Team"; pres.company = "ColorStd"; pres.title = ctx.title;
  const E = ctx.entries, n = E.length;
  const tocStart = ctx.summarySlide ? 3 : 2;
  const tocPages = Math.max(1, Math.ceil(n / TOC_MAX));
  const stdSlide = tocStart + tocPages;
  const firstDetail = stdSlide + 1;
  const total = stdSlide + n;
  const tocOf = i => tocStart + Math.floor(i / TOC_MAX);

  /* 1 · cover */
  const s1 = pres.addSlide(); s1.background = { color: PC.brandD };
  s1.addText(ctx.kicker || "企业内部颜色标准 · COLORSTD COLOUR STANDARDS", { x: 0.7, y: 0.6, w: 7.5, h: 0.35, fontFace: FF, fontSize: 12, color: "F3DDEE", bold: true, charSpacing: 1, margin: 0 });
  s1.addText(ctx.title, { x: 0.7, y: 1.05, w: 7.8, h: 0.75, fontFace: FF, fontSize: 28, bold: true, color: "FFFFFF", margin: 0, fit: "shrink" });
  s1.addText(ctx.bigCode || "", { x: 0.7, y: 1.95, w: 7.6, h: 1.25, fontFace: FF, fontSize: 66, bold: true, color: PC.yel, margin: 0 });
  s1.addText(ctx.name || "", { x: 0.7, y: 3.25, w: 7.6, h: 0.45, fontFace: FF, fontSize: 18, color: "FFFFFF", margin: 0, fit: "shrink" });
  s1.addText(ctx.meta || "", { x: 0.7, y: 3.74, w: 7.6, h: 0.36, fontFace: FF, fontSize: 12, color: "E7BEDD", margin: 0, fit: "shrink" });
  if (ctx.buyerLine) s1.addText(ctx.buyerLine, { x: 0.7, y: 4.12, w: 7.8, h: 0.36, fontFace: FF, fontSize: 11.5, color: "FFFFFF", margin: 0, fit: "shrink" });
  const tc = {}; E.forEach(e => { if (e.type && PT[e.type]) tc[e.type] = (tc[e.type] || 0) + 1; });
  let bx = 0.7; Object.entries(tc).forEach(([t, c]) => { s1.addShape(pres.ShapeType.roundRect, { x: bx, y: 4.62, w: 1.95, h: 0.42, fill: { color: PT[t][1] }, line: { color: PT[t][1] }, rectRadius: 0.1 }); s1.addText(`${TYPE_ZH[t]} ${TYPE_EN[t]} ${c}`, { x: bx, y: 4.62, w: 1.95, h: 0.42, fontFace: FF, fontSize: 10.5, bold: true, color: PT[t][0], align: "center", valign: "middle", margin: 0, fit: "shrink" }); bx += 2.08; });
  s1.addText("工厂 PPT 一式三份留存：采购 1 份 · 系统/公共盘 1 份 · 供应商 1 份（确认后须严格按此执行）\n屏幕颜色与 HEX 仅供参考；打样、验收以公司实体色卡或一式三份确认色样为准。\n3-Copy PPT Policy: Purchasing / Shared Drive / Supplier. Screen HEX for reference only; follow physical cards or approved swatches.", { x: 0.7, y: 6.26, w: 8.6, h: 0.82, fontFace: FF, fontSize: 9, color: "E7BEDD", margin: 0 });
  const fan = E.slice(0, 9);
  fan.forEach((e, i) => {
    const a = fan.length > 1 ? -40 + i * (68 / (fan.length - 1)) : 0, rad = a * Math.PI / 180, w = 1.2, h = 4.2, px = 10.35, py = 6.3;
    const cx = px + (h / 2) * Math.sin(rad), cy = py - (h / 2) * Math.cos(rad);
    s1.addShape(pres.ShapeType.roundRect, { x: cx - w / 2, y: cy - h / 2, w, h, fill: { color: hx(e.hex) }, line: { color: "FFFFFF", width: 1.5 }, rectRadius: 0.1, rotate: a });
  });
  if (!fan.length) s1.addText("（暂无颜色 / No Colours）", { x: 9.2, y: 3, w: 3, h: 0.5, fontFace: FF, fontSize: 14, color: "FFFFFF" });

  /* 2 · optional purchasing feedback summary */
  if (ctx.summarySlide) {
    const s2 = pres.addSlide(); s2.background = { color: "FFFFFF" };
    s2.addText(ctx.summarySlide.title || "采购反馈与跟进摘要 / Purchasing Feedback Summary", { x: 0.5, y: 0.35, w: 9.0, h: 0.55, fontFace: FF, fontSize: 22, bold: true, color: PC.ink, margin: 0 });
    s2.addShape(pres.ShapeType.roundRect, { x: 9.83, y: 0.42, w: 3.0, h: 0.4, fill: { color: PC.tint }, line: { color: PC.tint2, width: 0.75 }, rectRadius: 0.08 });
    s2.addText("进入色卡目录 Contents →", { x: 9.83, y: 0.42, w: 3.0, h: 0.4, fontFace: FF, fontSize: 10.5, bold: true, color: PC.brand, align: "center", valign: "middle", margin: 0 });
    linkBox(s2, pres, 9.83, 0.42, 3.0, 0.4, tocStart, "Contents");
    const sRows = ctx.summarySlide.rows.map(([k, v2, warn]) => [
      { text: k, options: { bold: true, color: PC.ink2, fill: { color: PC.tint } } },
      { text: String(v2 == null || v2 === "" ? "—" : v2), options: { color: warn ? PC.cand : PC.ink, bold: !!warn } }
    ]);
    s2.addTable(sRows, { x: 0.5, y: 1.08, w: 12.33, colW: [2.85, 9.48], fontFace: FF, fontSize: 10.5, border: { type: "solid", pt: 0.75, color: PC.line }, valign: "middle", margin: [0.06, 0.09, 0.06, 0.09] });
    footer(s2, pres, ctx, 2, total);
  }

  /* tocStart+ · contents */
  for (let p = 0; p < tocPages; p++) {
    const s = pres.addSlide(); s.background = { color: "FFFFFF" };
    const part = E.slice(p * TOC_MAX, (p + 1) * TOC_MAX);
    s.addText(tocPages > 1 ? `目录 Contents（${p + 1}/${tocPages}）` : "目录 Contents", { x: 0.5, y: 0.35, w: 6, h: 0.52, fontFace: FF, fontSize: 23, bold: true, color: PC.ink, margin: 0 });
    s.addText(`${ctx.footer} · 共 ${n} 色 / ${n} colours · 点击色块跳到对应页 / Click swatch to jump`, { x: 0.5, y: 0.9, w: 8.8, h: 0.3, fontFace: FF, fontSize: 10, color: PC.ink2, margin: 0 });
    s.addShape(pres.ShapeType.roundRect, { x: 9.83, y: 0.42, w: 3.0, h: 0.4, fill: { color: PC.tint }, line: { color: PC.tint2, width: 0.75 }, rectRadius: 0.08 });
    s.addText(ctx.kind === "supplier" ? "检验标准说明 Standards →" : "内部标准色库说明 About →", { x: 9.83, y: 0.42, w: 3.0, h: 0.4, fontFace: FF, fontSize: 10.5, bold: true, color: PC.brand, align: "center", valign: "middle", margin: 0 });
    linkBox(s, pres, 9.83, 0.42, 3.0, 0.4, stdSlide, "Standards");
    if (!part.length) s.addText("还没有颜色 / No colours yet", { x: 0.5, y: 3, w: 12.3, h: 0.6, fontFace: FF, fontSize: 16, color: PC.muted, align: "center" });
    const Lst = tocLayout(Math.max(1, part.length));
    const fs = Math.max(7, Math.min(12, Lst.tw * 6.2));
    part.forEach((e, j) => {
      const i = p * TOC_MAX + j, c = j % Lst.c, r = Math.floor(j / Lst.c);
      const x = 0.5 + c * (Lst.tw + Lst.g), y = 1.45 + r * (Lst.th + Lst.g), w = Lst.tw, h = Lst.th;
      const swH = h * 0.56;
      s.addShape(pres.ShapeType.rect, { x, y, w, h, fill: { color: "FFFFFF" }, line: { color: PC.line, width: 0.75 } });
      s.addShape(pres.ShapeType.rect, { x, y, w, h: swH, fill: { color: hx(e.hex) }, line: { color: PC.line, width: 0.75 } });
      if (e.type && PT[e.type]) { const tw = Math.min(w * 0.58, 0.9); s.addShape(pres.ShapeType.rect, { x: x + 0.05, y: y + 0.05, w: tw, h: Math.min(0.24, swH * 0.3), fill: { color: PT[e.type][1] }, line: { color: PT[e.type][1] } }); s.addText(`${TYPE_ZH[e.type]} ${TYPE_EN[e.type]}`, { x: x + 0.05, y: y + 0.05, w: tw, h: Math.min(0.24, swH * 0.3), fontFace: FF, fontSize: Math.max(6, fs - 3.5), bold: true, color: PT[e.type][0], align: "center", valign: "middle", margin: 0, fit: "shrink" }); }
      s.addText([
        { text: e.hb, options: { bold: true, fontSize: fs, color: PC.ink, breakLine: true } },
        { text: e.zh + (Lst.tw > 1.55 ? " " + e.en : ""), options: { fontSize: fs - 1.5, color: PC.ink2, breakLine: true } },
        { text: e.cardText + (e.confirmed ? "" : " *"), options: { fontSize: fs - 1.5, color: e.confirmed ? PC.brand : PC.cand, bold: true } }
      ], { x: x + 0.06, y: y + swH + 0.02, w: w - 0.12, h: h - swH - 0.04, fontFace: FF, valign: "middle", margin: 0, fit: "shrink" });
      linkBox(s, pres, x, y, w, h, firstDetail + i, `${e.hb} ${e.en}`);
    });
    if (E.some(e => !e.confirmed)) s.addText("* 待确认（待 QA 对卡、采购办确认色样或工厂补充） / Pending verification", { x: 0.5, y: 6.98, w: 7, h: 0.3, fontFace: FF, fontSize: 8.5, color: PC.cand, margin: 0 });
    footer(s, pres, ctx, tocStart + p, total);
  }

  /* stdSlide · standards / notes */
  const s3 = pres.addSlide(); s3.background = { color: "FFFFFF" };
  s3.addText(ctx.kind === "supplier" ? "检验标准说明 Inspection Standards" : "内部标准色库说明 About the Master Library", { x: 0.5, y: 0.35, w: 12, h: 0.55, fontFace: FF, fontSize: 23, bold: true, color: PC.ink, margin: 0 });
  if (ctx.kind === "supplier") {
    const rows = [[{ text: "项目 / Item", options: { bold: true, color: "FFFFFF", fill: PC.brand } }].concat(ctx.stdTypes.map(t => ({ text: `${TYPE_ZH[t]} ${TYPE_EN[t]}`, options: { bold: true, color: "FFFFFF", fill: PC.brand } })))];
    const add = (label, fn) => rows.push([{ text: label, options: { bold: true, fill: PC.tint } }].concat(ctx.stdTypes.map(t => ({ text: fn(stdType(t), t) }))));
    add("标准色卡 / Card Deck", (s, t) => `${s.basis}\n${(STD_EN.types[t] || {}).basis || ""}`);
    add("色差 / ΔE Tolerance", s => `${s.formula} ≤ ${s.deBase} + 加值 / Allowances`);
    add("光泽度 60° / Gloss", s => s.hasGloss ? s.gloss.map(g => `${g.gu}±${g.tol}`).join(", ") + " GU" : "不适用 / N/A");
    add("评定光源 / Illuminants", s => (s.light || []).join(" / "));
    add("检验方法 / Method", (s, t) => `${s.method}\n${(STD_EN.types[t] || {}).method || ""}`);
    add("无色库色样 / Sample Std", () => "无色卡工厂：剪取实物色样一式三份（存档/采购QA/工厂），工厂仅按色样操作；内部记录双标记（色样号+内部色卡号）并选定电子色卡 HEX/RGB\nNo-card factory: 3 physical copies (Archive/Pur+QA/Factory); internal record marks Sample No. + Internal Card + Official Digital HEX/RGB");
    add("PPT 留存 / 3-Copy PPT", () => "本工厂 PPT 一式三份：采购 1 份 · 系统/公共盘 1 份 · 供应商 1 份（确认后必须按此执行）\nKeep 3 copies: Purchasing / System Shared Drive / Supplier (binding production standard)");
    add("标准版本 / Version", (s, t) => stdSigned(t) ? `${STD().version || "V1.0"} · ${STD().effective || ""}` : "Draft");
    s3.addTable(rows, { x: 0.5, y: 1.05, w: 12.33, colW: [2.2].concat(ctx.stdTypes.map(() => (12.33 - 2.2) / Math.max(1, ctx.stdTypes.length))), fontFace: FF, fontSize: 9.5, color: PC.ink, border: { type: "solid", pt: 0.75, color: PC.line }, valign: "middle", margin: 0.05 });
  } else {
    s3.addText([
      { text: "• 企业内部颜色标准 V1.0：按材料选用四套色卡（RAL K7 / PANTONE C / U / TCX）；同时每个颜色固定 1 个 Web HEX 供内容组开发。", options: { breakLine: true } },
      { text: "  ColorStd Colour Standards V1.0: 4 physical card decks by material + 1 fixed Web HEX per colour for Content/Dev.", options: { breakLine: true, color: PC.ink2 } },
      { text: "• 无色库供应商流程：工厂寄色样 → 采购办收样登记 → 采购办确认并签发 CS-YYYY-工厂号-序号 作为厂标。", options: { breakLine: true } },
      { text: "  No-card supplier workflow: Factory sends physical sample → Purchasing Office logs & confirms → issues CS Sample No. as factory standard.", options: { breakLine: true, color: PC.ink2 } },
      { text: "• 屏幕颜色与 HEX 仅供参考；打样、验收必须以实体色卡或采购办确认色样为准。", options: { breakLine: true, bold: true } },
      { text: "  Screen colours & HEX are for reference only; sampling & QC acceptance must follow physical cards or Purchasing-approved samples.", options: { color: PC.ink2 } }
    ], { x: 0.5, y: 1.15, w: 12.3, h: 4.8, fontFace: FF, fontSize: 12.5, color: PC.ink, valign: "top", paraSpaceAfter: 6, margin: 0 });
  }
  backBtn(s3, pres, tocStart); footer(s3, pres, ctx, stdSlide, total);

  /* detail · one page per colour */
  E.forEach((e, i) => {
    const s = pres.addSlide(); s.background = { color: "FFFFFF" };
    s.addText([{ text: e.hb + "  ", options: { bold: true, color: PC.brand } }, { text: e.zh + "  ", options: { bold: true, color: PC.ink } }, { text: e.en, options: { color: PC.ink2 } }], { x: 0.5, y: 0.35, w: 9.2, h: 0.58, fontFace: FF, fontSize: 22, valign: "middle", margin: 0, fit: "shrink" });
    if (e.type && PT[e.type]) { s.addShape(pres.ShapeType.roundRect, { x: 10.63, y: 0.42, w: 2.2, h: 0.46, fill: { color: PT[e.type][1] }, line: { color: PT[e.type][1] }, rectRadius: 0.1 }); s.addText(`${TYPE_ZH[e.type]} ${TYPE_EN[e.type]}`, { x: 10.63, y: 0.42, w: 2.2, h: 0.46, fontFace: FF, fontSize: 11.5, bold: true, color: PT[e.type][0], align: "center", valign: "middle", margin: 0, fit: "shrink" }); }
    if (e.subline) s.addText(e.subline, { x: 0.5, y: 0.92, w: 12.3, h: 0.3, fontFace: FF, fontSize: 10, color: PC.ink2, margin: 0 });
    s.addShape(pres.ShapeType.rect, { x: 0.5, y: 1.38, w: 5.3, h: 5.25, fill: { color: "FFFFFF" }, line: { color: PC.line, width: 1 }, shadow: { type: "outer", blur: 6, offset: 2, angle: 90, color: "000000", opacity: 0.12 } });
    s.addShape(pres.ShapeType.rect, { x: 0.5, y: 1.38, w: 5.3, h: 4.15, fill: { color: hx(e.hex) }, line: { color: PC.line, width: 1 } });
    if (e.quad) { const qw = 5.3 / e.quad.length; e.quad.forEach(([lb, qh, code], qi) => { const qx = 0.5 + qi * qw; s.addShape(pres.ShapeType.rect, { x: qx, y: 1.38, w: qw, h: 4.15, fill: { color: hx(qh) }, line: { color: "FFFFFF", width: 1.5 } }); s.addShape(pres.ShapeType.rect, { x: qx + 0.08, y: 4.86, w: qw - 0.16, h: 0.58, fill: { color: "FFFFFF", transparency: 8 }, line: { color: "FFFFFF", width: 0 } }); s.addText([{ text: lb, options: { fontSize: 8.5, color: PC.ink2, breakLine: true } }, { text: code, options: { fontSize: 10, bold: true, color: PC.ink } }], { x: qx + 0.12, y: 4.88, w: qw - 0.24, h: 0.54, fontFace: FF, valign: "middle", margin: 0, fit: "shrink" }); }); }
    s.addText(e.cardText, { x: 0.7, y: 5.6, w: 4.9, h: 0.5, fontFace: FF, fontSize: e.quad ? 16 : 20, bold: true, color: PC.ink, margin: 0, fit: "shrink" });
    s.addText(e.cardName || "", { x: 0.7, y: 6.08, w: 4.9, h: 0.42, fontFace: FF, fontSize: 10, color: PC.ink2, margin: 0, fit: "shrink" });
    if (!e.confirmed) { s.addShape(pres.ShapeType.roundRect, { x: 0.7, y: 1.58, w: 2.55, h: 0.36, fill: { color: PC.candBg }, line: { color: "E3C766", width: 0.75 }, rectRadius: 0.08 }); s.addText(e.pendingLabel || "待确认 Pending", { x: 0.7, y: 1.58, w: 2.55, h: 0.36, fontFace: FF, fontSize: 9.5, bold: true, color: PC.cand, align: "center", valign: "middle", margin: 0, fit: "shrink" }); }
    if (!e.quad) s.addText(`Web HEX ${e.webHex || e.hex} · 屏幕参考 Screen Ref`, { x: 2.5, y: 5.22, w: 3.18, h: 0.26, fontFace: FF, fontSize: 8.5, color: textOn(e.hex) === "#FFFFFF" ? "FFFFFF" : PC.ink2, align: "right", margin: 0 });
    const rows = e.rows.map(([k, v2, warn]) => [{ text: k, options: { bold: true, color: PC.ink2, fill: { color: PC.tint } } }, Array.isArray(v2) ? { text: v2.length ? v2 : "—", options: { color: PC.ink } } : { text: String(v2 == null || v2 === "" ? "—" : v2), options: { color: warn ? PC.cand : PC.ink, bold: !!warn } }]);
    const rh = Math.min(0.36, (ctx.kind === "supplier" ? 4.4 : 5.18) / Math.max(1, rows.length));
    s.addTable(rows, { x: 6.15, y: 1.38, w: 6.68, colW: [2.15, 4.53], rowH: rh, fontFace: FF, fontSize: rows.length > 11 ? 8.8 : 9.8, border: { type: "solid", pt: 0.75, color: PC.line }, valign: "middle", margin: [0, 0.07, 0, 0.07] });
    if (ctx.kind === "supplier") {
      const bw = (6.68 - 0.2) / 3;
      ["买手 Buyer", "采购 Purchasing", "QA 质量"].forEach((lb, j) => {
        const x = 6.15 + j * (bw + 0.1);
        s.addShape(pres.ShapeType.rect, { x, y: 6.2, w: bw, h: 0.58, fill: { color: "FFFFFF" }, line: { color: PC.line, width: 0.75, dashType: "dash" } });
        s.addText([{ text: lb, options: { bold: true, color: PC.ink2, breakLine: true } }, { text: "签字/日期 Sign/Date:", options: { color: PC.muted } }], { x: x + 0.08, y: 6.21, w: bw - 0.16, h: 0.56, fontFace: FF, fontSize: 9, valign: "middle", margin: 0 });
      });
    }
    backBtn(s, pres, tocOf(i)); footer(s, pres, ctx, firstDetail + i, total);
  });
  const blob = await cleanZip(await pres.write({ outputType: "blob", compression: true }));
  if (ctx.returnBlob) return { blob, fileName: ctx.fileName, slides: total };
  await saveFile(ctx.fileName, blob);
  return { fileName: ctx.fileName, slides: total };
}

function supplierEntries(s, items) {
  return SUP_TYPES.flatMap(t => items.filter(i => (i.type || "tbd") === t).sort((a, b) => (a.order || 0) - (b.order || 0))).map(it => {
    const c = itemCard(it), isTbd = !it.type || it.type === "tbd", t = isTbd ? null : stdType(it.type), signed = !isTbd && stdSigned(it.type);
    const m = c.m.hb ? c.m : { hb: it.hb || "?", nameZh: it.nameZh || "", nameEn: it.nameEn || "", webHex: "#CCCCCC" };
    const whx = mWebHex(m);
    const matBi = t && it.material ? biOpt(it.type, "materials", it.material, optLabel(t.materials, it.material)) : "—";
    const procBi = t && it.process ? biOpt(it.type, "processes", it.process, optLabel(t.processes, it.process)) : "—";
    const finBi = t && it.finish ? biOpt(it.type, "finishes", it.finish, optLabel(t.finishes, it.finish)) : "—";
    const glossBi = it.type === "textile" ? "不适用 / N/A" : (!t ? "—" : (it.glossGU != null ? `${it.glossGU} GU ± ${it.glossTol}` : "—"));
    const deBi = !t ? "—" : (it.deltaE != null && it.deltaE !== "" ? `ΔE00 ≤ ${Number(it.deltaE).toFixed(1)}` : (suggestDE(it.type, it.process || "", it.finish || "", it.gloss || "").v ? `ΔE00 ≤ ${suggestDE(it.type, it.process || "", it.finish || "", it.gloss || "").v}` : "—"));
    const ex = t ? (t.extras || []).filter(([k]) => (it.extra || {})[k]) : [];
    const extras = ex.length ? [["附加检验项 / Extra Tests", ex.map(([k, l]) => `${l.replace(/[（(].*?[）)]/g, "").trim()}：${it.extra[k]}`).join("；")]] : [];

    let basisVal = "—", cardText = "—", cardName = "", pendingLabel = "待确认 / Pending";
    if (c.isSample) {
      const mcTxt = c.matchedCard ? ` · 内部色卡 ${c.matchedCard.label}` : "";
      const dgTxt = c.digitalCard ? ` · 电子色卡 ${c.digitalCard.hex} ${c.digitalCard.rgb}` : "";
      basisVal = `色样号 Sample No.: ${c.sampleNo || "待确认 / Pending"}${mcTxt}${dgTxt} (${biSampleSt(c.sampleStatus)})`;
      cardText = c.sampleNo || "色样待确认 / Pending Sample";
      cardName = c.confirmed ? `实物色样一式三份（工厂按色样操作）${mcTxt}` : "无色库留样确认中 / Physical Sample Pending";
      pendingLabel = "色样待确认 / Sample Pending";
    } else if (c.isSpecial) {
      cardText = c.specialType === "tie_dye" ? "扎染工艺 / Tie-Dye" : "镀锌原色 / Raw Galvanised";
      cardName = "不在 V1.0 纯色卡范围 / Out of Solid Card Scope";
      basisVal = cardText;
      pendingLabel = "特殊工艺 / Special Finish";
    } else if (c.isPending) {
      cardText = c.pendingReason === "needs_fabric_breakdown" ? "待按布料拆分 / Breakdown TBD" : "待工厂回传 / Awaiting Reply";
      cardName = "12/09 采购收集待补充 / Pending Purchasing Update";
      basisVal = cardText;
      pendingLabel = "待回传 / Awaiting Reply";
    } else {
      cardText = c.card ? trackLabel(c.card) : "—";
      basisVal = cardText + (c.crossSystem ? "（跨体系 Cross-Sys）" : "") + (c.notInCatalog ? "（目录未收录）" : "") + (c.confirmed ? "" : "（待确认 / Pending）");
      cardName = c.r ? ([refName(c.r), ({ RAL: "RAL CLASSIC K7 2019", PMC: "PANTONE Coated", PMU: "PANTONE Uncoated", FHI: "PANTONE FHI" })[c.r.sys]].filter(Boolean).join(" · ")) : (c.notInCatalog ? "数字化目录未收录，请核对实体色卡 / Verify Physical Card" : "");
      pendingLabel = c.crossSystem ? "跨体系待核对 / Cross-Sys" : "卡号待确认 / Card Pending";
    }

    const extraRows = [];
    if (c.crossSystem && c.nearestExpected) {
      extraRows.push(["跨体系就近参考 / Nearest Std", `${c.nearestExpected.sys} ${c.nearestExpected.code} (ΔE ${c.nearestExpected.dE}) — 建议核对或寄色样 / Verify or Sample`, true]);
    }
    if (it.facCard) extraRows.push(["工厂原报 / Factory Ref", it.facCard]);
    if (it.canComplyRaw) extraRows.push(["配合度反馈 / Compliance", it.canComplyRaw, ["no", "conditional", "feedback"].includes(it.canComply)]);
    if (it.sku) extraRows.push(["款号 / SKU", skuRuns(it.sku)]);

    return {
      type: it.type || "tbd", hex: c.hex || whx, webHex: whx, hb: m.hb + (c.outOf49 ? " (49外)" : ""), zh: m.nameZh, en: m.nameEn,
      cardText, cardName, confirmed: c.confirmed, pendingLabel,
      subline: `供应商 Supplier ${s.code} ${s.name || ""}${it.products ? " · " + it.products : ""}`,
      rows: [
        ["产品类型 / Type", `${TYPE_ZH[it.type || "tbd"]} ${TYPE_EN[it.type || "tbd"]}`],
        ["标准依据 / Standard Basis", basisVal, !c.confirmed],
        ["Web HEX (内容组 / Content)", c.outOf49 ? "清单外待定 / Out of 49" : `${whx}（屏幕仅供参考 / Screen Ref Only）`],
        ["材质 · 工艺 · 表面", `${matBi} · ${procBi} · ${finBi}`],
        ["光泽 60° & 色差 ΔE", `${glossBi} · ${deBi}` + (!t || signed ? "" : " (Draft)"), !t || !signed],
        ["光源 & 检验方法", t ? `${(it.light || []).join("/") || "—"} · ${t.method}` : "按材质回传后适用金属/塑料/布料检验标准"]
      ].concat(extras).concat([
        ["适用产品 / Products", it.products || "—"]
      ]).concat(extraRows).concat([
        ["封样号 & 状态 / Seal & St", `${it.sealNo || "—"} · ${(ITEM_STATUS[it.status] || ITEM_STATUS.draft)[0]} / ${ITEM_ST_EN[it.status || "draft"] || "Draft"}`],
        ["备注 / Notes", it.note || "—"]
      ])
    };
  });
}
function skuRuns(skus) {
  const ks = skuTokens(skus); const out = [];
  ks.forEach((k, i) => { const u = skuUrl(k); out.push(u ? { text: k, options: { hyperlink: { url: u, tooltip: "Open product page" }, color: "0563C1", underline: { style: "sng" } } } : { text: k }); if (i < ks.length - 1) out.push({ text: "、" }); });
  return out;
}
function supplierDeckCtx(s, items, v, returnBlob) {
  const E = supplierEntries(s, items);
  const concrete = TYPES.filter(t => items.some(i => i.type === t));
  const stdTypes = concrete.length ? concrete : TYPES.slice();
  const sk = typeof supStatusKey === "function" ? supStatusKey(s) : (s.surveyStatus || "pilot");
  const sm = (typeof SUP_STATUS_MAP !== "undefined" && SUP_STATUS_MAP[sk]) || { zh: sk, en: sk };
  const stats = s.surveyStats || {};
  const cntSummary = [
    `共 ${E.length} 色`,
    stats.validCodes ? `标准目录匹配 ${stats.validCodes}` : "",
    stats.crossSystem ? `跨体系待核对 ${stats.crossSystem}` : "",
    stats.needsSample ? `需寄色样 ${stats.needsSample}` : "",
    stats.special ? `特殊工艺 ${stats.special}` : "",
    stats.pending ? `待补充/拆分 ${stats.pending}` : "",
    stats.transferred ? `已转单 ${stats.transferred}` : ""
  ].filter(Boolean).join(" · ");
  const hasSurveySummary = !!(s.buyer || s.surveyStatus || (s.complianceSummary && s.complianceSummary.length) || (s.transferredNotes && s.transferredNotes.length));
  const summarySlide = hasSurveySummary ? {
    title: `采购反馈与跟进摘要 / Feedback Summary (${s.code})`,
    rows: [
      ["供应商代码与名称 / Supplier", `${s.code} · ${s.name || ""}`],
      ["采购对接与状态 / Buyer & Status", `${s.buyer || "—"} · ${sm.zh} / ${sm.en}（来源：${s.surveySource || "试点"}）`],
      ["主营与涉及材质 / Materials", (s.categories || []).join("；") || "—"],
      ["颜色构成统计 / Breakdown", cntSummary || `共 ${E.length} 色`],
      ["工厂配合度反馈 / Compliance", (s.complianceSummary && s.complianceSummary.length) ? s.complianceSummary.join("；") : "（待 12/14 前工厂回传）", sk !== "replied_codes" || (s.complianceSummary || []).some(x => x.includes("不能"))],
      ["转单 / 49色外 / Special Notes", [s.transferredNotes && s.transferredNotes.length ? "已转单不录入：" + s.transferredNotes.join("；") : "", stats.outOf49 ? `含 ${stats.outOf49} 项 49 标准色清单外上报颜色，需 QE/采购定夺` : ""].filter(Boolean).join(" | ") || "无 / None"],
      ["下一步推进动作 / Next Action", s.needsFabricBreakdown ? "1) 请采购按具体布料材质拆分颜色对应关系；2) 明确后发起寄色样或匹配 TCX。" : sk === "awaiting_reply" ? "1) 跟进工厂于 12/14 前回传材质与色卡；2) 如无色卡，直接发起寄色样由采购办确认。" : stats.needsSample ? "1) 安排无卡号/自编色号颜色寄送实物色样至采购办确认签发 CS 编号；2) 对已有卡号色完成 QA 核对与封样。" : "1) 对已上报卡号（及跨体系色号）完成实物对卡与封样确认；2) 更新签字版发厂生效。"]
    ]
  } : null;
  return {
    kind: "supplier", title: "供应商标准色卡 / Supplier Colour Standard", kicker: "企业内部颜色标准 · SUPPLIER COLOUR STANDARD",
    bigCode: s.code, name: s.name || "",
    meta: `版本 v${v} · 导出 ${today()} · 共 ${E.length} 色 / ${E.length} colours`,
    buyerLine: `${s.buyer ? `采购对接 Buyer: ${s.buyer} · ` : ""}状态 Status: ${sm.zh} / ${sm.en}`,
    summarySlide,
    footer: `供应商 Supplier ${s.code} · v${v}`, entries: E, stdTypes,
    fileName: `供应商色卡_${cleanFileName(s.code)}_v${v}_${today()}.pptx`,
    returnBlob: !!returnBlob
  };
}
async function buildSupplierDeckBlob(sid, version) {
  const s = state.suppliers[sid]; if (!s) return null;
  const items = version ? version.items : (s.items || []);
  const v = version ? version.v : (s.version || 0);
  return await buildDeck(supplierDeckCtx(s, items, v, true));
}
window.buildSupplierDeckBlob = buildSupplierDeckBlob;
async function exportSupplierPPT(sid, version) {
  const s = state.suppliers[sid]; if (!s) return;
  const items = version ? version.items : (s.items || []);
  const v = version ? version.v : (s.version || 0);
  toast(L("正在生成 PPT…", "Generating PPTX…"));
  await buildDeck(supplierDeckCtx(s, items, v, false));
}
async function exportBatchSupplierPPTs(sids) {
  if (typeof JSZip === "undefined" || typeof PptxGenJS === "undefined") { toast(L("缺少 PPT/ZIP 组件，无法批量导出", "Missing PPT/ZIP component")); return; }
  const ids = (sids || []).filter(id => state.suppliers[id]);
  if (!ids.length) { toast(L("当前列表没有供应商可导出", "No suppliers to export")); return; }
  const zip = new JSZip();
  for (let i = 0; i < ids.length; i++) {
    const s = state.suppliers[ids[i]];
    toast(L(`正在打包 (${i + 1}/${ids.length})：${s.code}…`, `Exporting (${i + 1}/${ids.length}): ${s.code}…`), 8000);
    const res = await buildSupplierDeckBlob(ids[i]);
    if (res && res.blob) zip.file(res.fileName, await res.blob.arrayBuffer());
  }
  const zblob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
  await saveFile(`内部标准供应商色卡PPT_批量_${ids.length}家_${today()}.zip`, zblob);
}
function appRows(m) {
  const apps = mApps(m);
  if (!apps.length) return [["允许色差 / ΔE", "按检验标准计算 / Per Inspection Standards"]];
  const rows = apps.slice(0, 4).map((a, i) => {
    const type = appType(a);
    const v = [appMatProc(a), appDEStd(a), a.sealNo ? "Seal " + a.sealNo : "", a.projectNo ? "Proj " + a.projectNo : "", a.repSku ? "SKU " + a.repSku : ""].filter(Boolean).join(" · ");
    return [`应用 ${i + 1} / App ${i + 1} (${type ? TYPE_EN[type] : "—"})`, v];
  });
  if (apps.length > 4) rows.push(["其他应用 / More", `+${apps.length - 4} (see Excel)`]);
  return rows;
}
async function exportMasterPPT() {
  const ms = mList().filter(m => m.status !== "retired");
  const fams = FAMILIES.map(f => f.id);
  ms.sort((a, b) => (fams.indexOf(a.family) - fams.indexOf(b.family)) || String(a.hb).localeCompare(String(b.hb), "en", { numeric: true }));
  const E = ms.map(m => {
    const h = m.refs && m.refs.hard, t = m.refs && m.refs.textile, pc = m.refs && m.refs.coated, main = h || pc || t, r = h ? refGet("RAL", h.code) : null;
    const use = mUsage(m.id);
    const conf = TRACKS.some(tr => m.refs && m.refs[tr] && m.refs[tr].status === "confirmed");
    const rt = t ? refGet("FHI", t.code) : null;
    const whx = mWebHex(m), wrgb = hexToRgb(whx);
    const quad = TRACKS.filter(tr => m.refs && m.refs[tr]).map(tr => [TRACK_S[tr], mTrackHex(m, tr) || "#CCCCCC", m.refs[tr].system === "TCX" ? m.refs[tr].code + " TCX" : m.refs[tr].system === "RAL" ? "RAL " + m.refs[tr].code : m.refs[tr].code + (m.refs[tr].system === "PMC" ? " C" : " U")]);
    return {
      hex: mHex(m), webHex: whx, quad: quad.length > 1 ? quad : null, hb: m.hb, zh: m.nameZh, en: m.nameEn,
      cardText: quad.length > 1 ? [h && "RAL " + h.code, pc && pc.code + " C", t && t.code + " TCX"].filter(Boolean).join(" · ") : main ? trackLabel(main) : `Web HEX ${whx}`,
      cardName: [r && refName(r), rt && rt.en].filter(Boolean).join(" / ") || `屏幕仅供参考 / Screen Ref Only`,
      confirmed: m.status === "approved" && conf,
      pendingLabel: "待补号/待确认 / Pending",
      subline: `${famZh(m.family)} / ${m.family} · ${(STAGE[mStage(m)] || [])[1] || ""} / ${(STAGE_EN[mStage(m)] || [])[0] || ""}`,
      rows: [
        ["公司色号 / HB Code", m.hb],
        ["色系 / Family", `${famZh(m.family)} / ${m.family}`],
        ["Web HEX (内容组 / Content)", `${whx} · RGB(${wrgb.join(",")})${m.webHexSource ? " · " + m.webHexSource : ""} · 屏幕参考 / Screen Ref`],
        ["阶段 / Stage", `${(STAGE[mStage(m)] || [])[1] || ""} / ${(STAGE_EN[mStage(m)] || [])[0] || ""}`, m.status !== "approved"],
        ...TRACKS.map(tr => { const x = m.refs && m.refs[tr]; return [`${TRACK_T[tr]} / ${TRACK_T_EN[tr]}`, x ? `${trackLabel(x)}${x.status === "confirmed" ? "" : " (Pending)"}` : "—", x && x.status !== "confirmed"]; }),
        ["Salsify SKU / 主力厂", m.sku ? `${fmtN(m.sku)} (${m.skuPct}%) · ${String(m.topFac || "").split("；").slice(0, 2).join("；")}` : "—"],
      ].concat(appRows(m)).concat([
        ["已用于供应商 / Suppliers", use.length ? use.map(u => u.code).join("、") : "—"],
        ["备注 / Notes", m.note || "—"]
      ])
    };
  });
  toast(L("正在生成 PPT…", "Generating PPTX…"));
  await buildDeck({
    kind: "master", title: "内部标准色库 / Master Colour Library", kicker: "企业内部颜色标准 · MASTER COLOUR LIBRARY",
    bigCode: `${E.length} 色`, name: "ColorStd Standard Colour Library (Bilingual)",
    meta: `企业内部颜色标准 ${NM ? NM.meta.version + " · " + NM.meta.release : ""} · 导出 ${today()} · 共 ${E.length} 色`,
    footer: "内部标准色库 Master Library", entries: E, stdTypes: [], fileName: `内部标准色库_双语含HEX_${today()}.pptx`
  });
}

/* ---------- Excel ---------- */
const XS = {
  title: { font: { bold: true, sz: 14, color: { rgb: PC.brandD } } },
  sub: { font: { sz: 10, color: { rgb: PC.ink2 } } },
  head: { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: PC.brand } }, alignment: { vertical: "center", wrapText: true }, border: { bottom: { style: "thin", color: { rgb: PC.line } } } },
  cell: { alignment: { vertical: "center", wrapText: true }, border: { bottom: { style: "thin", color: { rgb: PC.line } } } },
  warn: { font: { color: { rgb: PC.cand }, bold: true }, alignment: { vertical: "center", wrapText: true }, border: { bottom: { style: "thin", color: { rgb: PC.line } } } }
};
function sheetFrom(title, sub, head, rows, widths, swatchCol) {
  const aoa = [[title], [sub], [], head].concat(rows.map(r => r.map(c => (c && typeof c === "object") ? c.v : c)));
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["A1"].s = XS.title; ws["A2"].s = XS.sub;
  head.forEach((h, j) => { const a = XLSX.utils.encode_cell({ r: 3, c: j }); ws[a].s = XS.head; });
  rows.forEach((r, i) => r.forEach((c, j) => {
    const a = XLSX.utils.encode_cell({ r: 4 + i, c: j }); if (!ws[a]) ws[a] = { t: "s", v: "" };
    if ((j === swatchCol || (c && c.swatch)) && c && c.hex) ws[a].s = Object.assign({}, XS.cell, { fill: { fgColor: { rgb: hx(c.hex) } }, font: { color: { rgb: textOn(c.hex) === "#FFFFFF" ? "FFFFFF" : "201A23" }, sz: 9 } });
    else ws[a].s = (c && c.warn) ? XS.warn : XS.cell;
  }));
  ws["!cols"] = widths.map(w => ({ wch: w }));
  ws["!rows"] = [{ hpt: 22 }, { hpt: 16 }, { hpt: 6 }, { hpt: 30 }].concat(rows.map(() => ({ hpt: 28 })));
  ws["!freeze"] = { xSplit: 0, ySplit: 4 };
  ws["!views"] = [{ state: "frozen", ySplit: 4 }];
  return ws;
}

async function exportSupplierXlsx(sid) {
  if (typeof XLSX === "undefined") { toast(L("缺少 Excel 组件", "Excel missing")); return; }
  const s = state.suppliers[sid]; const items = itemsSorted(s);
  const head = [
    "序号 / #", "产品类型 / Type", "公司色号 / HB Code", "中文名 / ZH", "英文名 / EN",
    "标准依据（色卡 / 确认色样） / Standard Basis", "依据状态 / Basis Status", "Web HEX (参考 / Ref)",
    "色块（屏幕参考） / Swatch", "材质 / Material", "工艺 / Process", "表面效果 / Finish",
    "光泽度 60° / Gloss", "色差上限 / ΔE00", "标准状态 / Std Status", "评定光源 / Light",
    "附加检验项 / Extra Tests", "适用产品 / Products", "工厂原报 / Factory Ref", "采购配合度 / Compliance", "款号 / SKU", "封样号 / Seal No.", "状态 / Status", "备注 / Notes"
  ];
  const rows = items.map((it, i) => {
    const c = itemCard(it), isTbd = !it.type || it.type === "tbd", t = isTbd ? null : stdType(it.type), signed = !isTbd && stdSigned(it.type);
    const whx = mWebHex(c.m);
    const basisTxt = c.isSample ? `色样标准 ${c.sampleNo || "待确认"}` : c.isSpecial ? (c.specialType === "tie_dye" ? "扎染工艺" : "镀锌原色") : c.isPending ? (c.pendingReason === "needs_fabric_breakdown" ? "待按布料拆分" : "待回传") : (c.card ? trackLabel(c.card) : "");
    const stTxt = c.isSample ? biSampleSt(c.sampleStatus) : c.isSpecial ? "特殊工艺 / Special" : c.isPending ? "待回传 / Pending" : ((c.confirmed ? "已确认 / Confirmed" : "待确认 / Pending") + (c.crossSystem ? " · 跨体系" : "") + (c.notInCatalog ? " · 目录未收录" : ""));
    const matBi = t && it.material ? biOpt(it.type, "materials", it.material, optLabel(t.materials, it.material)) : "—";
    const procBi = t && it.process ? biOpt(it.type, "processes", it.process, optLabel(t.processes, it.process)) : "—";
    const finBi = t && it.finish ? biOpt(it.type, "finishes", it.finish, optLabel(t.finishes, it.finish)) : "—";
    const glossBi = it.type === "textile" ? "N/A" : (!t ? "—" : (it.glossGU != null ? `${it.glossGU} GU ± ${it.glossTol}` : "—"));
    const deBi = !t ? "—" : (it.deltaE != null && it.deltaE !== "" ? `ΔE00 ≤ ${Number(it.deltaE).toFixed(1)}` : (suggestDE(it.type, it.process || "", it.finish || "", it.gloss || "").v ? `ΔE00 ≤ ${suggestDE(it.type, it.process || "", it.finish || "", it.gloss || "").v}` : "—"));
    const ex = t ? (t.extras || []).filter(([k]) => (it.extra || {})[k]).map(([k, l]) => `${l}：${it.extra[k]}`).join("\n") : "";
    return [
      i + 1, `${TYPE_ZH[it.type || "tbd"]} / ${TYPE_EN[it.type || "tbd"]}`, (c.m.hb || it.hb) + (c.outOf49 ? " (49外)" : ""), c.m.nameZh || it.nameZh, c.m.nameEn || it.nameEn,
      basisTxt, { v: stTxt, warn: !c.confirmed }, c.outOf49 ? "Out-of-49" : whx, { v: c.hex || whx, hex: c.hex || whx },
      matBi, procBi, finBi, glossBi, deBi,
      { v: signed ? `${STD().version || "V1.0"} · ${STD().effective || ""}` : "Draft", warn: !signed },
      (it.light || []).join(" / "), ex, it.products || "", it.facCard || "", { v: it.canComplyRaw || "", warn: ["no", "conditional", "feedback"].includes(it.canComply) }, it.sku || "", it.sealNo || "",
      `${(ITEM_STATUS[it.status] || ITEM_STATUS.draft)[0]} / ${ITEM_ST_EN[it.status || "draft"] || "Draft"}`, it.note || ""
    ];
  });
  const wb = XLSX.utils.book_new();
  const ws1 = sheetFrom(`供应商颜色库 Supplier Library ${s.code} ${s.name || ""}`, `v${s.version || 0} · ${today()} · 采购 Buyer: ${s.buyer || "—"} · ${items.length} 色 · ${SCREEN_FOOT_BI}`, head, rows, [6, 14, 14, 11, 15, 22, 22, 15, 13, 16, 16, 16, 12, 12, 16, 12, 26, 22, 20, 26, 20, 14, 14, 24], 8);
  const skuCol = head.indexOf("款号 / SKU");
  items.forEach((it, i) => { const u = skuTokens(it.sku).map(skuUrl).find(Boolean); const a = XLSX.utils.encode_cell({ r: 4 + i, c: skuCol }); if (u && ws1[a]) ws1[a].l = { Target: u, Tooltip: "Open product page" }; });
  XLSX.utils.book_append_sheet(wb, ws1, "颜色清单 Colour List");
  const kHead = ["序号 / #", "公司色号 / HB", "中文名 / ZH", "英文名 / EN", "SKU", "官网产品名 / Product", "官网 Colour", "网页观感 / Web Look", "工厂色卡 / Factory Ref", "官网链接 / URL"];
  const kRows = []; items.forEach(it => { const c = itemCard(it); skuTokens(it.sku).forEach(k => { const f = SUP-DEMO.get(k) || {}; kRows.push([kRows.length + 1, c.m.hb || "", c.m.nameZh || "", c.m.nameEn || "", k, f.name || "", f.site || "", f.hex ? { v: f.hex + (f.look ? " · " + f.look : ""), hex: f.hex } : "", f.card || it.facCard || "", skuUrl(k)]); }); });
  if (kRows.length) {
    const ws2 = sheetFrom(`SKU 官网链接 · ${s.code}`, SCREEN_FOOT_BI, kHead, kRows, [6, 10, 10, 14, 14, 44, 14, 24, 18, 56], 7);
    kRows.forEach((r, i) => { const a = XLSX.utils.encode_cell({ r: 4 + i, c: 4 }); if (r[9] && ws2[a]) { ws2[a].l = { Target: r[9], Tooltip: "Open PDP" }; ws2[a].s = Object.assign({}, ws2[a].s, { font: { color: { rgb: "0563C1" }, underline: true } }); } });
    XLSX.utils.book_append_sheet(wb, ws2, "SKU 官网链接");
  }
  const sHead = ["产品类型 / Type", "标准色卡 / Card", "色差公式 / Formula", "ΔE 基础 / Base", "光泽档位 / Gloss", "评定光源 / Light", "检验方法 / Method", "附加检验项 / Extra", "版本 / Version", "批准 / Signed"];
  const sRows = TYPES.map(k => { const t = stdType(k); return [`${t.label} / ${t.en}`, `${t.basis}\n${(STD_EN.types[k] || {}).basis || ""}`, t.formula, t.deBase, t.hasGloss ? t.gloss.map(g => `${g.gu}±${g.tol} GU`).join(", ") : "N/A", (t.light || []).join(" / "), `${t.method}\n${(STD_EN.types[k] || {}).method || ""}`, (t.extras || []).map(e => e[1]).join("；"), { v: stdSigned(k) ? `${STD().version || "V1.0"} · ${STD().effective || ""}` : "Draft", warn: !stdSigned(k) }, stdSigned(k) ? `${t.signed.by} ${t.signed.date}` : ""]; });
  XLSX.utils.book_append_sheet(wb, sheetFrom(`检验标准 Inspection Standards ${STD().version || ""}`, SCREEN_FOOT_BI, sHead, sRows, [14, 34, 10, 10, 28, 12, 42, 34, 18, 18], -1), "检验标准 Standards");
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  await saveFile(`供应商颜色库_双语_${s.code}_v${s.version || 0}_${today()}.xlsx`, new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
}

async function exportMasterXlsx() {
  if (typeof XLSX === "undefined") { toast(L("缺少 Excel 组件", "Excel missing")); return; }
  const ms = mList();
  const head = [
    "公司色号 / HB Code", "中文名 / ZH", "英文名 / EN", "色系 / Family", "阶段 / Stage",
    "Web HEX (内容组 / Content)", "Web 色块（屏幕参考）",
    "金属 RAL / Metal", "RAL 名称", "RAL 色块",
    "塑料光面 PANTONE C", "C 色块", "塑料哑面 PANTONE U", "U 色块",
    "布料 PANTONE TCX", "TCX 名称", "TCX 色块",
    "卡号来源 / Source", "应用记录数 / Apps", "用于供应商 / Suppliers", "Salsify SKU", "主力工厂 / Top Factories", "备注 / Notes"
  ];
  const rows = ms.map(m => {
    const h = m.refs && m.refs.hard, t = m.refs && m.refs.textile, st = mStage(m), whx = mWebHex(m);
    return [
      m.hb, m.nameZh, m.nameEn, `${famZh(m.family)} / ${m.family}`,
      { v: `${STAGE[st][1]} / ${(STAGE_EN[st] || [st])[0]}`, warn: !USABLE.includes(st) },
      whx, { v: whx, hex: whx, swatch: true },
      h ? { v: "RAL " + h.code + (h.status === "confirmed" ? "" : " (Pending)"), warn: h.status !== "confirmed" } : "", h ? refName(refGet("RAL", h.code)) : "", h && refGet("RAL", h.code) ? { v: refGet("RAL", h.code).hex, hex: refGet("RAL", h.code).hex, swatch: true } : "",
      ...["coated", "uncoated"].flatMap(tr => { const x = m.refs && m.refs[tr], rr = x && refGet(TRACK_SYS[tr], x.code); return [x ? { v: trackLabel(x) + (x.status === "confirmed" ? "" : " (Pending)"), warn: x.status !== "confirmed" } : "", rr ? { v: rr.hex, hex: rr.hex, swatch: true } : ""]; }),
      t ? { v: t.code + " TCX" + (t.status === "confirmed" ? "" : " (Pending)"), warn: t.status !== "confirmed" } : "", t ? refName(refGet("FHI", t.code)) : "", t && refGet("FHI", t.code) ? { v: refGet("FHI", t.code).hex, hex: refGet("FHI", t.code).hex, swatch: true } : "",
      TRACKS.map(tr => m.refs && m.refs[tr] && m.refs[tr].source).filter((v, i, a) => v && a.indexOf(v) === i).join("；"), mApps(m).length,
      mUsage(m.id).map(u => u.code).join("、"), m.sku || "", m.topFac || "", m.note || ""
    ];
  });
  const webHead = ["公司色号 / HB Code", "标准英文名 / Standard EN", "标准中文名 / Standard ZH", "色系 / Family", "官方 sRGB HEX", "官方 RGB", "校准来源 / Official sRGB Source", "色块（屏幕参考）", "卖点名 / Selling Names", "提示 / Notice"];
  const webRows = ms.map(m => {
    const whx = mWebHex(m), nm = nmOf(m.hb);
    return [m.hb, m.nameEn, m.nameZh, `${m.family} / ${famZh(m.family)}`, whx, `RGB(${hexToRgb(whx).join(", ")})`, m.webHexSource || "Official sRGB", { v: whx, hex: whx, swatch: true }, nm && nm.sell ? nm.sell.join("; ") : "", "屏幕颜色仅供参考 / Screen colour for reference only"];
  });
  const aHead = ["公司色号 / HB", "中文名 / ZH", "英文名 / EN", "阶段 / Stage", "产品类型 / Type", "材料 / Material", "工艺 / Process", "允许色差 / ΔE", "封样号 / Seal No.", "项目号 / Project", "代表 SKU", "产品描述 / Desc", "QA", "采购 / Purchasing", "买手 / Buyer", "备注 / Notes"];
  const aRows = []; ms.forEach(m => mApps(m).forEach(a => { const type = appType(a), tt = type ? stdType(type) : null; aRows.push([m.hb, m.nameZh, m.nameEn, STAGE[mStage(m)][1], type ? `${TYPE_ZH[type]} / ${TYPE_EN[type]}` : "", tt ? optLabel(tt.materials, a.mat.split(":")[1]) : "", tt && a.process ? optLabel(tt.processes, a.process) : "", appDEStd(a), a.sealNo || "", a.projectNo || "", a.repSku || "", a.productDesc || "", (a.people || {}).qa || "", (a.people || {}).purchasing || "", (a.people || {}).buyer || "", a.note || ""]); }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheetFrom("内部标准色库 Master Colour Library", `导出 ${today()} · 共 ${ms.length} 色 · ${SCREEN_FOOT_BI}`, head, rows, [12, 11, 14, 16, 16, 16, 12, 14, 18, 9, 16, 9, 16, 9, 15, 18, 9, 28, 10, 14, 10, 28, 22], 6), "内部标准色库 Master");
  XLSX.utils.book_append_sheet(wb, sheetFrom("内容组 Web HEX Content Dev", `内容组官方 sRGB HEX/RGB 清单 · ${today()} · ${SCREEN_FOOT_BI}`, webHead, webRows, [13, 18, 13, 18, 16, 18, 28, 14, 26, 36], 7), "内容组 Web HEX");
  XLSX.utils.book_append_sheet(wb, sheetFrom("应用记录 Applications", `导出 ${today()} · 共 ${aRows.length} 条`, aHead, aRows.length ? aRows : [["（暂无应用记录 / None yet）"]], [11, 11, 14, 10, 14, 14, 14, 11, 16, 13, 12, 34, 10, 12, 10, 18], -1), "应用记录 Apps");
  if (typeof samplesList === "function" && samplesList().length) {
    const smps = samplesList();
    const fmtCp = cp => cp ? `${cp.archive ? "存档✓" : "存档✗"} / ${cp.purchasingQA ? "采购QA✓" : "采购QA✗"} / ${cp.factory ? "工厂✓" : "工厂✗"}` : "待确认";
    const sh = ["工厂 / Factory", "采购 / Buyer", "HB 色号", "中文名 / ZH", "英文名 / EN", "类型 / Type", "状态 / Status", "色样号 / Sample No.", "内部评定色卡号 / Internal Card", "电子色卡号 / Digital HEX & RGB", "一式三份 / 3 Copies", "对卡判定 / Decision", "快递单号 / Tracking", "确认日期 / Approved", "确认人 / Confirmed By"];
    const sr = smps.map(x => [x.supplierCode, x.buyer || "", x.matchedMasterHb || x.hb, x.nameZh, x.nameEn, x.productType || "", `${(SAMPLE_STATUS_MAP[x.status] || {}).zh || x.status} / ${(SAMPLE_STATUS_MAP[x.status] || {}).en || x.status}`, x.sampleNo || "", x.matchedCard ? x.matchedCard.label : "", x.digitalCard ? `${x.digitalCard.hex} · ${x.digitalCard.rgb}` : (x.matchedCard ? `${x.matchedCard.hex} · ${rgbStr(x.matchedCard.hex)}` : ""), fmtCp(x.copies), x.resolution && SAMPLE_RES_MAP[x.resolution] ? `${SAMPLE_RES_MAP[x.resolution].zh} / ${SAMPLE_RES_MAP[x.resolution].en}` : "", x.trackingNo || "", x.confirmedAt || "", x.confirmedBy || ""]);
    XLSX.utils.book_append_sheet(wb, sheetFrom("色样确认台账 Colour Samples", `共 ${smps.length} 条 · 一式三份留存 + 双标记（色样号/内部色卡号/电子色卡号）`, sh, sr, [12, 16, 11, 11, 14, 12, 24, 20, 20, 26, 26, 26, 18, 14, 18], -1), "色样台账 Samples");
  }
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  await saveFile(`内部标准色库_双语含HEX_${today()}.xlsx`, new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
}

async function exportSamplesXlsx() {
  if (typeof XLSX === "undefined") { toast(L("缺少 Excel 组件", "Excel missing")); return; }
  const smps = samplesList();
  const fmtCp = cp => cp ? `${cp.archive ? "存档✓" : "存档✗"} / ${cp.purchasingQA ? "采购QA✓" : "采购QA✗"} / ${cp.factory ? "工厂✓" : "工厂✗"}` : "待确认";
  const head = ["工厂代码 / Factory", "采购 / Buyer", "HB 色号", "中文名 / ZH", "英文名 / EN", "电子色卡预览", "类型 / Type", "填写材质 / Material", "工厂填报色号 / Reported", "状态 / Status", "① 色样号 / Sample No.", "① 内部评定实体色卡号 / Internal Card", "② 电子色卡号 (官方 HEX / RGB)", "色样一式三份 (存档/采购QA/工厂)", "对卡判定 / Resolution", "关联标准色 / Linked HB", "快递单号 / Tracking", "寄出日期 / Sent", "收样人 / Receiver", "收样日期 / Rcvd", "确认人 / Confirmed By", "确认日期 / Approved", "重寄说明 / Redo Note", "SKU", "备注 / Notes"];
  const rows = smps.map(s => {
    const m = (s.matchedMasterId && state.master[s.matchedMasterId]) || (s.masterId ? state.master[s.masterId] : null);
    const whx = (s.digitalCard && s.digitalCard.hex) || (s.matchedCard && s.matchedCard.hex) || (m ? mWebHex(m) : "#CCCCCC");
    const st = SAMPLE_STATUS_MAP[s.status] || {};
    const rm = s.resolution && SAMPLE_RES_MAP[s.resolution] ? `${SAMPLE_RES_MAP[s.resolution].zh} / ${SAMPLE_RES_MAP[s.resolution].en}` : "";
    const dg = s.digitalCard ? `${s.digitalCard.hex} · ${s.digitalCard.rgb} (${s.digitalCard.source || ""})` : (s.matchedCard ? `${s.matchedCard.hex} · ${rgbStr(s.matchedCard.hex)}` : "");
    return [s.supplierCode, s.buyer || "", s.matchedMasterHb || s.hb, s.nameZh, s.nameEn, { v: whx, hex: whx, swatch: true }, s.productType || "", s.matRaw || "", s.reportedCode || "", { v: `${st.zh || s.status} / ${st.en || s.status}`, warn: s.status !== "approved" }, s.sampleNo || "", s.matchedCard ? s.matchedCard.label : "", dg, fmtCp(s.copies), rm, s.matchedMasterHb || "", s.trackingNo || "", s.sentAt || "", s.receivedBy || "", s.receivedAt || "", s.confirmedBy || "", s.confirmedAt || "", s.reworkNote || "", s.skus || "", s.note || ""];
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheetFrom("无色库供应商色样双标记与一式三份台账 / Dual-Code Colour Sample Log", `导出 ${today()} · 共 ${smps.length} 条 · ${SCREEN_FOOT_BI}`, head, rows.length ? rows : [["—"]], [12, 16, 11, 11, 14, 12, 11, 20, 20, 24, 20, 22, 34, 28, 28, 12, 16, 12, 14, 12, 18, 12, 24, 22, 22], 5), "色样台账 Samples");
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  await saveFile(`供应商寄色样确认台账_${today()}.xlsx`, new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
}

async function exportCollectionXlsx() {
  if (typeof XLSX === "undefined" || !COLL) { toast(L("暂无数据或缺少 Excel 组件", "Missing data or Excel library")); return; }
  const wb = XLSX.utils.book_new();
  const dHead = ["HB 色号 / HB Code", "中文名 / ZH", "英文名 / EN", "Web HEX", "轨道 / Track", "状态 / Status", "建议/确认卡号 / Code", "支持工厂 / Factories", "备选 / Competing", "跨体系提示 / Cross-Sys", "色卡建议 参考"];
  const dRows = [];
  mList().forEach(m => TRACKS.forEach(tr => {
    const info = (COLL.draftSuggestions[m.hb] || {})[tr]; if (!info) return;
    const sug = info.suggested || {};
    dRows.push([m.hb, m.nameZh, m.nameEn, { v: mWebHex(m), hex: mWebHex(m), swatch: true }, TRACK_T_EN[tr] || tr, { v: info.status === "confirmed_pilot" ? "Confirmed (Pilot)" : info.status === "draft_pending" ? "草案 · 待定 / Draft · Pending" : info.status, warn: info.status === "draft_pending" }, sug.display || "—", (sug.factories || []).map(f => f.factoryCode).join(", "), (info.competing || []).map(c => c.display).join("; "), (info.crossHints || []).map(h => h.nearestExpected ? `${h.factoryCode}:${h.reportedDisplay}→${h.nearestExpected.sys} ${h.nearestExpected.code}` : "").filter(Boolean).join("; "), info.altCode || ""]);
  }));
  XLSX.utils.book_append_sheet(wb, sheetFrom("采购收集草案建议色号 / Draft Suggestions (Pending)", `${COLL.meta.sourceFile} · ${SCREEN_FOOT_BI}`, dHead, dRows, [12, 11, 14, 12, 22, 22, 20, 26, 22, 28, 16], 3), "草案建议 Draft");
  const rHead = ["行 / Row", "采购 / Buyer", "工厂 / Factory", "HB", "英文名 / EN", "材质 / Material", "填报色号 / Reported", "标准卡号 / Parsed", "在库 / In Catalog", "跨体系 / Cross-Sys", "配合度 / Compliance", "需寄色样 / Needs Sample"];
  const rRows = COLL.rows.filter(r => r.matRaw || r.canComplyRaw || r.codeRaw).map(r => [r.row, r.buyer, r.factoryCode, r.hb || "Out-of-49", r.reportedEn, r.matRaw, r.codeRaw, r.inCatalog ? r.display : "—", r.inCatalog ? "Yes" : "No", r.crossSystem ? "Yes" : "", r.canComplyRaw, { v: r.needsSample ? "Yes" : "", warn: !!r.needsSample }]);
  XLSX.utils.book_append_sheet(wb, sheetFrom("有效工厂回传明细 / Factory Replies", SCREEN_FOOT_BI, rHead, rRows, [8, 16, 10, 10, 14, 20, 20, 18, 12, 12, 28, 14], -1), "工厂回传 Replies");
  const eHead = ["工厂 / Factory", "采购 / Buyer", "分类 / Category", "原因 / Reason", "颜色数 / Rows"];
  const eRows = COLL.excludedFactories.map(x => [x.factoryCode, x.buyer, x.excludeType, x.reason, x.colourCount]);
  XLSX.utils.book_append_sheet(wb, sheetFrom("已排除工厂 / Excluded Factories", "不合作 / 破产 / 木制品单独列示", eHead, eRows, [12, 18, 20, 44, 12], -1), "排除工厂 Excluded");
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  await saveFile(`采购收集汇总与草案_${today()}.xlsx`, new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
}
