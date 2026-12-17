/* ===== 03c 工厂在用产品（SUP-DEMO / SUP-DEMO / SUP-DEMO · 同款产品合并 · 官方产品图 · SKU 官网链接） ===== */
const SUP-DEMO = window.__HB_FTY_SKUS__ || { rows: [], families: [], images: {} };
const SUP-DEMO = SUP-DEMO.search || "https://www.colorstd.co.uk/catalogsearch/result?q=";
const SUP-DEMO = (SUP-DEMO.rows || []).map(r => ({ fac: r[0], hb: r[1], sku: r[2], desc: r[3], site: r[4], name: r[5], url: r[6] ? (/^https?:/.test(r[6]) ? r[6] : SUP-DEMO.u0 + r[6]) : "", img: r[7] ? (/^https?:/.test(r[7]) ? r[7] : SUP-DEMO.i0 + r[7]) : "", card: r[8] }));
const SUP-DEMO = new Map(SUP-DEMO.map(r => [r.sku, r]));
const SUP-DEMO = (SUP-DEMO.families || []).map(f => ({ hb: f[0], fac: f[1], label: f[2], imgSku: f[3], rows: f[4].map(i => SUP-DEMO[i]), sizes: f[5] }));
const SUP-DEMO = hb => SUP-DEMO.filter(r => r.hb === hb);
const skuTokens = s => String(s || "").split(/[、,，;；\s]+/).map(x => x.trim()).filter(Boolean);
// 官网产品页；工厂资料里没有页面的 SKU 给官网搜索链接
const skuUrl = sku => { const k = String(sku).trim(), r = SUP-DEMO.get(k); return r && r.url ? r.url : (/^\d{5,9}$/.test(k) ? SUP-DEMO + encodeURIComponent(k) : ""); };
const skuLinksHTML = s => skuTokens(s).map(k => { const u = skuUrl(k); return u ? `<a class="mono" href="${esc(u)}" target="_blank" rel="noopener" title="${SUP-DEMO.get(k) && SUP-DEMO.get(k).url ? "打开官网产品页" : "在官网搜索这个 SKU"}">${esc(k)}</a>` : `<span class="mono">${esc(k)}</span>`; }).join("、");
// 官网 Colour 写法 → 标准名（按「标准 V1.0」对照表）
function siteStd(site) {
  const k = String(site || "").trim().toLowerCase(); if (!k) return "";
  const nm = window.__HB_NAMING__; if (!nm) return site;
  const c = nm.colours.find(x => x.std.toLowerCase() === k); if (c) return c.std;
  const m = nm.mapping.find(x => String(x.raw).toLowerCase() === k); return m ? m.std : site;
}
function SUP-DEMO(hb) {
  const rs = SUP-DEMO(hb); const by = {}; rs.forEach(r => { by[r.fac] = (by[r.fac] || 0) + 1; });
  return { n: rs.length, text: Object.entries(by).map(([f, n]) => `${f} ${n} 款`).join(" · ") };
}
function openFty(mid) {
  const m = state.master[mid]; if (!m) return; const all = SUP-DEMO(m.hb); if (!all.length) return;
  const fams = SUP-DEMO.filter(f => f.hb === m.hb).sort((a, b) => (!!b.imgSku - !!a.imgSku) || (b.rows.length - a.rows.length)), noPage = all.filter(r => !r.url);
  const ref = (m.refs || {}).hard, r0 = ref ? refGet("RAL", ref.code) : null;
  const facs = [...new Set(all.map(r => r.fac))];
  let fac = "", q = "", lim = 24; const open = new Set();
  const card = (f, fi) => {
    const r1 = f.rows[0], src = f.imgSku ? "data:image/jpeg;base64," + SUP-DEMO.images[f.imgSku] : r1.img;
    const sites = {}; f.rows.forEach(r => { if (r.site) sites[r.site] = (sites[r.site] || 0) + 1; });
    const wrong = Object.entries(sites).filter(([s2]) => siteStd(s2) !== m.nameEn);
    const site = Object.entries(sites).filter(([s2]) => siteStd(s2) === m.nameEn).map(([s2]) => s2)[0] || "";
    const shown = open.has(fi) ? f.rows : f.rows.slice(0, 8);
    return `<div class="SUP-DEMO">
      <a class="SUP-DEMO${src ? "" : " noimg"}" href="${esc(r1.url)}" target="_blank" rel="noopener" title="打开官网产品页">${src ? `<img loading="lazy" src="${esc(src)}" alt="${esc(f.label)}" onerror="this.parentNode.classList.add('noimg');this.remove()">` : ""}<span class="ph">打开官网看产品图 ↗</span></a>
      <div class="SUP-DEMO">
        <div class="row" style="gap:6px;align-items:flex-start"><b class="SUP-DEMO" title="${esc(r1.name)}">${esc(f.label)}</b><span class="sp"></span><span class="tag gray">${esc(f.fac)}</span></div>
        <div class="small muted">${f.rows.length} 款${site ? ` · 官网 Colour ${esc(site)}` : ""}${wrong.length ? ` <span class="tag warn">${wrong.map(([s2, n]) => `${n} 款录为 ${esc(s2)}`).join("、")}</span>` : ""}</div>
        <div class="skus">${shown.map(r => `<a class="skuc" href="${esc(r.url)}" target="_blank" rel="noopener" title="${esc(r.name)}"><b class="mono">${esc(r.sku)}</b>${f.sizes[f.rows.indexOf(r)] ? `<small>${esc(f.sizes[f.rows.indexOf(r)])}</small>` : ""}</a>`).join("")}${f.rows.length > 8 && !open.has(fi) ? `<button type="button" class="skuc more" data-fopen="${fi}">＋${f.rows.length - 8}</button>` : ""}</div>
        <div class="small muted">工厂：${esc(r1.card)}</div>
      </div></div>`;
  };
  const list = () => fams.map((f, i) => [f, i]).filter(([f]) => (!fac || f.fac === fac) && (!q || (f.label + " " + f.rows.map(r => r.sku + " " + r.name).join(" ")).toLowerCase().includes(q.toLowerCase())));
  const noPageHTML = () => { const L = noPage.filter(r => !fac || r.fac === fac); return L.length ? `<details class="SUP-DEMO"><summary>官网没找到产品页的 SKU（${L.length} 款）· 点 SKU 在官网搜索</summary><div class="skus" style="margin-top:8px">${L.map(r => `<a class="skuc" href="${esc(SUP-DEMO + encodeURIComponent(r.sku))}" target="_blank" rel="noopener" title="${esc(r.fac + " · " + r.desc)}"><b class="mono">${esc(r.sku)}</b><small>${esc(r.fac)}</small></a>`).join("")}</div></details>` : ""; };
  openModal(`<div class="dh"><div style="flex:1;min-width:0"><h3>${L("工厂在用产品", "Factory SKUs")} · ${esc(m.hb)} ${esc(m.nameZh)} ${esc(m.nameEn)}</h3>
      <div class="muted small" style="margin-top:3px">${L("标准金属卡号", "Standard Metal Card")} <span class="refp"><i style="background:${r0 ? r0.hex : "#ccc"}"></i>${esc(ref ? trackLabel(ref) : "—")}</span> · ${fams.length} ${L("类产品", "groups")} · ${L("共", "total")} ${all.length} ${L("款", "SKUs")}</div></div>
      <button class="x" type="button" data-mclose>×</button></div>
    <div class="db">
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <span class="row" style="gap:6px">${[["", L(`全部 ${fams.length} 类`, `All (${fams.length})`)]].concat(facs.map(f => [f, `${f} (${fams.filter(x => x.fac === f).length})`])).map(([k, l]) => `<button type="button" class="pk ${k === fac ? "on" : ""}" data-ffac="${k}">${esc(l)}</button>`).join("")}</span>
        <span class="sp"></span>${searchBox("SUP-DEMO", L("搜 SKU / 产品名", "Search SKU / Product"), "", "width:220px")}
      </div>
      <p class="muted small" style="margin:0 0 10px">${L("同一款产品不同尺寸合成一张卡。点图片或 SKU 打开官网产品页。", "Same product across sizes grouped per card. Click image or SKU for live PDP.")}</p>
      <div class="SUP-DEMO" id="SUP-DEMO"></div>
      <div style="text-align:center;margin-top:12px"><button class="btn" type="button" id="SUP-DEMO">${L("显示更多", "Show More")}</button></div>
      <div id="SUP-DEMO" style="margin-top:12px"></div>
    </div>`, el => {
    const paint = () => {
      const Lst = list(); $("#SUP-DEMO", el).innerHTML = Lst.slice(0, lim).map(([f, i]) => card(f, i)).join("") || `<div class="empty">${L("没有符合条件的产品", "No matching products")}</div>`;
      const more = $("#SUP-DEMO", el); more.style.display = Lst.length > lim ? "" : "none"; more.textContent = L(`显示更多（还有 ${Lst.length - lim} 类）`, `Show More (${Lst.length - lim} left)`);
      $("#SUP-DEMO", el).innerHTML = q ? "" : noPageHTML();
      $$("[data-fopen]", el).forEach(b => b.onclick = () => { open.add(+b.dataset.fopen); paint(); });
    };
    $$("[data-ffac]", el).forEach(b => b.onclick = () => { fac = b.dataset.ffac; lim = 24; $$("[data-ffac]", el).forEach(x => x.classList.toggle("on", x === b)); paint(); });
    const qi = $("#SUP-DEMO", el); if (qi) { qi.oninput = () => { if (qi.dataset.ime === "1") return; q = qi.value.trim(); lim = 24; paint(); }; qi.addEventListener("compositionstart", () => qi.dataset.ime = "1"); qi.addEventListener("compositionend", () => { qi.dataset.ime = ""; q = qi.value.trim(); paint(); }); }
    $("#SUP-DEMO", el).onclick = () => { lim += 24; paint(); };
    paint();
  }, true);
}
