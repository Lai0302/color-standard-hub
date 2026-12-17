/* ===== 05 inspection standards per product type (检验标准 · 中英双语) ===== */
function drawStd(v) {
  const S = STD(), ed = state.stEdit && !state.ro;
  v.innerHTML = `
  <div class="row" style="margin-bottom:12px"><div><p class="h2">${L("检验标准", "Inspection Standards")} ${esc(S.version || "")} · ${L("按产品类型", "By Product Type")}</p><p class="sub">${L("供应商色库里每个颜色都要先选产品类型，系统按这里的规则带出光泽档位、允许色差、光源和检验方法。", "Supplier items pick a product type first; gloss, ΔE00 tolerances, illuminants and methods follow these rules.")}</p></div><span class="sp"></span>
  ${state.ro ? "" : (ed ? `<button class="btn" type="button" id="stCancel">${L("取消", "Cancel")}</button><button class="btn pri" type="button" id="stSave">${L("保存标准", "Save Standards")}</button>` : `<button class="btn" type="button" id="stEdit">${L("编辑标准（QA）", "Edit Standards (QA)")}</button>`)}</div>
  <div class="notice" style="margin-bottom:14px"><span>${esc(stdFieldL(null, "note", S.note || ""))}<br>${L("允许色差 = 基础值 + 工艺加值 + 表面加值 + 光泽加值。", "Allowed ΔE00 = Base + Process + Finish + Gloss allowance.")}</span></div>
  <div class="stgrid">${TYPES.map(k => { const t = S.types[k], signed = stdSigned(k);
    return `<div class="card panel" data-type="${k}">
      <div class="row"><span class="ic ${k}" style="width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-weight:800">${typeIcL(k)}</span><div><p class="h2">${esc(typeL(k))}</p><span class="tag ${signed ? "ok" : "gray"}">${signed ? `${esc(S.version || "V1.0")} · ${esc(S.effective || "")}` : L("修订中", "Draft")}</span></div></div>
      <dl class="kv">
        <dt>${L("标准色卡", "Standard Card")}</dt><dd>${esc(stdFieldL(k, "basis", t.basis))}</dd>
        <dt>${L("色差公式", "Formula")}</dt><dd>${ed ? `<input class="f" data-k="formula" value="${esc(t.formula)}">` : esc(t.formula)}</dd>
        <dt>${L("ΔE 基础值", "Base ΔE")}</dt><dd>${ed ? `<input class="f" type="number" step="0.1" data-k="deBase" value="${t.deBase}">` : `≤ ${Number(t.deBase).toFixed(1)}`}</dd>
        <dt>${L("评定光源", "Illuminants")}</dt><dd>${ed ? `<input class="f" data-k="light" value="${esc((t.light || []).join(" / "))}">` : esc((t.light || []).join(" / "))}</dd>
        <dt>${L("检验方法", "Method")}</dt><dd>${ed ? `<textarea class="f" rows="3" data-k="method">${esc(t.method)}</textarea>` : esc(stdFieldL(k, "method", t.method))}</dd>
        <dt>${L("批准", "Approved By")}</dt><dd>${ed ? `<input class="f" data-k="sby" value="${esc(t.signed.by)}" placeholder="${L("QA 负责人", "QA Lead")}">` : esc(t.signed.by || "—")}</dd>
        <dt>${L("批准日期", "Date")}</dt><dd>${ed ? `<input class="f" type="date" data-k="sdate" value="${esc(t.signed.date)}">` : esc(t.signed.date || "—")}</dd>
      </dl>
      ${t.hasGloss ? `<p class="small muted" style="margin:10px 0 0">${L("光泽度档位（60°）", "60° Gloss Tiers")}</p><table class="mini"><tr><th>${L("档位", "Tier")}</th><th>${L("公差", "Tolerance")}</th><th>${L("ΔE 加值", "+ΔE")}</th></tr>${t.gloss.map((g, i) => `<tr><td>${g.gu} GU</td><td>${ed ? `± <input type="number" step="1" data-g="${i}:tol" value="${g.tol}">` : "± " + g.tol}</td><td>${ed ? `<input type="number" step="0.1" data-g="${i}:add" value="${g.add || 0}">` : "+" + (g.add || 0)}</td></tr>`).join("")}</table>` : `<p class="small muted" style="margin:10px 0 0">${L("布料不测光泽度；以原布剪样和灰卡评级为准。", "Gloss N/A for textile; inspect via fabric swatch & grey scale.")}</p>`}
      <p class="small muted" style="margin:10px 0 0">${L("工艺加值", "Process Allowance")}</p><table class="mini">${t.processes.map((p, i) => `<tr><td>${esc(optLabelL(k, "processes", p[0], p[1]))}</td><td>${ed ? `<input type="number" step="0.1" data-p="${i}" value="${p[2]}">` : "+" + p[2]}</td></tr>`).join("")}</table>
      <p class="small muted" style="margin:10px 0 0">${L("表面 / 组织加值", "Finish / Weave Allowance")}</p><table class="mini">${t.finishes.map((p, i) => `<tr><td>${esc(optLabelL(k, "finishes", p[0], p[1]))}</td><td>${ed ? `<input type="number" step="0.1" data-f="${i}" value="${p[2]}">` : "+" + p[2]}</td></tr>`).join("")}</table>
      <p class="small muted" style="margin:10px 0 0">${L("附加检验项（按产品技术要求）", "Extra Tests (per product spec)")}</p><div class="small">${(t.extras || []).map(e => `<span class="tag gray" style="margin:2px 4px 2px 0">${esc(optLabelL(k, "extras", e[0], e[1]))}</span>`).join("")}</div>
      <p class="small muted" style="margin:10px 0 0">${L("可选材质：", "Materials: ")}${t.materials.map(x => esc(optLabelL(k, "materials", x[0], x[1]))).join("、")}</p>
    </div>`; }).join("")}</div>`;
  if (state.ro) return;
  if ($("#stEdit")) $("#stEdit").onclick = () => { state.stEdit = true; render(); };
  if ($("#stCancel")) $("#stCancel").onclick = () => { state.stEdit = false; render(); };
  if ($("#stSave")) $("#stSave").onclick = async () => {
    const d = clone(S);
    for (const card of $$("[data-type]")) {
      const t = d.types[card.dataset.type]; const val = k => $(`[data-k="${k}"]`, card).value.trim();
      t.formula = val("formula") || "ΔE00"; t.deBase = Math.max(0.1, +val("deBase") || 1);
      t.light = val("light").split(/[\/、,，\s]+/).filter(Boolean); t.method = val("method");
      t.signed = { by: val("sby"), date: val("sdate") };
      $$("[data-g]", card).forEach(e => { const [i, f] = e.dataset.g.split(":"); t.gloss[+i][f] = +e.value || 0; });
      $$("[data-p]", card).forEach(e => { t.processes[+e.dataset.p][2] = +e.value || 0; });
      $$("[data-f]", card).forEach(e => { t.finishes[+e.dataset.f][2] = +e.value || 0; });
      if ((t.signed.by && !t.signed.date) || (!t.signed.by && t.signed.date)) { toast(typeL(card.dataset.type) + L("：批准人和日期需同时填写", ": Approver and date must both be filled")); return; }
    }
    d.updatedAt = nowISO(); d.version = "S-" + today();
    await dbSet("settings", "standards", d); state.stEdit = false; toast(L("检验标准已保存。", "Inspection standards saved."), 4200);
  };
}
