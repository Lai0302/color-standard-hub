/* ===== 07 boot: header, language toggle, mode switch, data menu, subscriptions ===== */
function paintHeader() {
  document.documentElement.lang = isEn() ? "en" : "zh-CN";
  $("#appName").innerHTML = isEn() ? `${esc(APP.en)}<span>${esc(APP.zh)}</span>` : `${esc(APP.zh)}<span>${esc(APP.en)}</span>`;
  $("#appSig").textContent = `v${APP.ver} · ${APP.date} · ${APP.credit}`;
  $("#appFoot").textContent = `${APP.zh} ${APP.en} · ${APP.credit}`;
  const fn = $("#appFootNote");
  if (fn) fn.textContent = L(
    "屏幕颜色与 HEX 仅供查找与近似预览；打样、验收以公司实体色卡（RAL CLASSIC K7 2019 · PANTONE Formula Guide C / U · PANTONE FHIP110A）或封存实物色样为准。",
    "Screen colours & HEX are for reference only; sampling & QC acceptance must follow physical colour cards (RAL K7 2019 · PANTONE C/U · FHIP110A) or archived physical swatches."
  );
  document.title = isEn() ? `${APP.en} · ColorStd` : `${APP.zh} · 内部标准`;
  if ($("#meLb")) $("#meLb").textContent = L("使用人", "User");
  if ($("#meName")) $("#meName").placeholder = L("填写姓名", "Your name");
  if ($("#dataBtn")) $("#dataBtn").textContent = L("数据备份", "Backup");
  if ($("#meRole")) {
    const opts = { qa: L("QA 质量", "QA"), purchasing: L("采购", "Purchasing"), buyer: L("买手", "Buyer"), other: L("其他", "Other") };
    $$("#meRole option").forEach(o => { if (opts[o.value]) o.textContent = opts[o.value]; });
  }
}

function langSwHTML() {
  const en = isEn();
  return `<button type="button" class="${!en ? "on" : ""}" data-lang="zh">中</button><button type="button" class="${en ? "on" : ""}" data-lang="en">EN</button>`;
}
function paintLang() {
  const sw = $("#langSw"); if (!sw) return;
  sw.innerHTML = langSwHTML();
  $$("[data-lang]", sw).forEach(b => b.onclick = () => {
    const v = b.dataset.lang === "en" ? "en" : "zh";
    if (v === getLang()) return;
    try { localStorage.setItem(LANG_KEY, v); } catch (e) {}
    paintLang(); paintHeader(); paintMode();
    if (typeof window.__refreshRuntimeBanner === "function") window.__refreshRuntimeBanner();
    closeDrawer(); closeModal(); render();
    toast(v === "en" ? "Switched to English" : "已切换为中文");
  });
}

function modeSwHTML() {
  return `<button type="button" class="${state.demo ? "" : "on"}" data-mode="live" title="${L("只显示已经确定的数据，可以编辑", "Live working data (editable)")}">${L("现状版", "Live Data")}</button><button type="button" class="${state.demo ? "on" : ""}" data-mode="full" title="${L("四套色卡完整方案，给别人演示用，不能编辑", "Full 4-deck proposal demo (read-only)")}">${L("完整版 · 演示", "Full Demo")}</button>`;
}
function paintMode() {
  const sw = $("#modeSw"); if (!sw) return; if (!FULL) { sw.style.display = "none"; return; }
  sw.innerHTML = modeSwHTML();
  $("#modeBar").innerHTML = state.demo ? `${L("<b>完整版 · 演示</b>　当前色库 × 四套色卡（金属 RAL · 塑料 PANTONE C / U · 布料 TCX）的拟定演示方案，只供演示，不能修改；真实实证色库请看「现状版」。", "<b>Full Demo</b> — 4 proposed card decks demo (read-only). Switch to Live Data to view/edit real records.")}<button type="button" class="linkbtn" data-mode="live">${L("切换到现状版", "Switch to Live Data")}</button>` : "";
  $$("[data-mode]").forEach(b => b.onclick = () => { const v = b.dataset.mode === "full"; if (v === state.demo) return; state.demo = v; try { localStorage.setItem("hbp-mode", v ? "full" : "live"); } catch (e) {} closeDrawer(); closeModal(); applyMode(); paintMode(); render(); toast(v ? L("已切换到完整版（演示）：不能修改", "Switched to Full Demo (read-only)") : L("已切换到现状版", "Switched to Live Data")); });
}

state.roBase = state.ro = !!(RT && RT.isReadOnly && RT.isReadOnly());
paintLang();
paintHeader();
paintMode();
if (window.__BRAND_LOGO__) $("#brandLogo").src = window.__BRAND_LOGO__; else $("#brandLogo").style.display = "none";
if (state.ro) {
  $("#meBox").innerHTML = `<span class="me-lb" id="meLb">${L("使用人", "User")}</span><span class="ro">${L("只读访客（不能修改）", "Read-Only Visitor")}</span><button class="btn sm" id="dataBtn" type="button">${L("数据备份", "Backup")}</button>`;
} else {
  $("#meRole").value = state.me.role; $("#meName").value = state.me.name;
  const saveMe = () => { state.me = { role: $("#meRole").value, name: $("#meName").value.trim() }; try { localStorage.setItem("hbp-user", JSON.stringify(state.me)); } catch (e) {} };
  $("#meRole").onchange = () => { saveMe(); toast(L("身份已切换为 ", "Role: ") + whoAmI()); render(); };
  $("#meName").onchange = () => { saveMe(); if (state.me.name) toast(L("已记住使用人：", "Signed in as ") + whoAmI()); };
}

/* Close any open dropdown menus on outside click */
document.addEventListener("click", e => {
  if (!e.target.closest(".dd")) $$(".dd.open").forEach(el => el.classList.remove("open"));
});

$("#dataBtn").onclick = () => {
  const isSrv = RT && RT.isServer && RT.isServer();
  openModal(`<div class="dh"><h3>${L("数据备份与迁移", "Data Backup & Restore")}</h3><button class="x" data-mclose>×</button></div>
  <div class="db">
    <p style="margin-top:0">${L("当前模式：", "Current mode: ")}<b>${isSrv ? L("内网共享（多人实时同步，数据保存在服务器 db.json）", "LAN Shared Server (real-time SSE sync)") : L("单机离线（数据保存在本机浏览器）", "Offline Standalone (saved in browser localStorage)")}</b></p>
    <div class="notice brand">${L("单机版的数据只在这台电脑的这个浏览器里。换电脑、清理浏览器前，请先导出备份；同事要看同一份数据，请用内网共享服务或把备份发给对方导入。", "Standalone data lives in this browser's localStorage. Export a JSON backup before switching PCs or clearing browser data.")}</div>
    <div class="row" style="margin-top:14px"><button class="btn pri" type="button" id="bkOut">${L("导出全部数据（.json）", "Export Full Backup (.json)")}</button>${state.ro ? "" : `<label class="btn" style="cursor:pointer">${L("导入备份（合并）", "Import Backup (Merge)")}<input type="file" id="bkIn" accept=".json" hidden></label>`}${!isSrv && !state.ro ? `<button class="btn danger" type="button" id="bkReset">${L("恢复为初始数据", "Reset to Snapshot")}</button>` : ""}</div>
    ${!isSrv && !state.ro && window.__restoreBefore ? `<p class="small muted" style="margin:14px 0 6px">${L("打开新版本时，本机原来的数据已自动另存。需要的话可以换回原来的数据。", "Previous local data was backed up on upgrade.")}</p><button class="btn" type="button" id="bkBefore">${L("换回升级前的本机数据", "Restore Pre-Upgrade Data")}</button>` : ""}
  </div><div class="df"><button class="btn" data-mclose>${L("关闭", "Close")}</button></div>`, m => {
    $("#bkOut", m).onclick = () => { if (!RT) return; saveFile(`颜色标准平台_数据备份_${today()}.json`, new Blob([RT.exportBackup()], { type: "application/json" })); };
    if ($("#bkIn", m)) $("#bkIn", m).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const n = await RT.importBackup(await f.text(), "merge"); toast(L(`已导入 ${n} 条记录`, `Imported ${n} records`)); closeModal(); } catch (err) { toast(L("导入失败：文件格式不对", "Import failed: invalid JSON backup")); } };
    if ($("#bkBefore", m)) $("#bkBefore", m).onclick = async () => { closeModal(); if (await confirmBox(L("换回升级前的本机数据？当前修改会被替换。", "Restore pre-upgrade local data?"), L("换回", "Restore"))) window.__restoreBefore(); };
    if ($("#bkReset", m)) $("#bkReset", m).onclick = async () => { closeModal(); if (await confirmBox(L("恢复为初始数据会清除本机所有修改。建议先导出备份。", "Reset all local edits to initial snapshot?"), L("恢复初始", "Reset"))) window.__localReset && window.__localReset(); };
  });
};

(async () => {
  const db = await window.claude.use("db");
  state.db = db; state.dl = await window.claude.use("downloads");
  if (!db) { $("#view").innerHTML = `<div class="empty card">${L("数据组件没有加载成功，请用 Chrome 或 Edge 打开。", "Data runtime failed to load; please open with Chrome or Edge.")}</div>`; return; }
  const sub = (col, fn) => db.collection(col).onSnapshot(snap => { const o = {}; snap.docs.forEach(d => { o[d.id] = d.data(); }); fn(o); render(); });
  sub("master", o => { state.liveMaster = o; applyMode(); state.loaded.master = true; });
  sub("suppliers", o => { state.suppliers = o; state.loaded.suppliers = true; });
  sub("samples", o => { state.samples = o; state.loaded.samples = true; });
  sub("supplierVersions", o => { state.versions = o; });
  sub("settings", o => { state.standards = o.standards || null; state.loaded.settings = true; });
  render();
  if (window.__dataUpgraded && !(RT && RT.isServer && RT.isServer())) setTimeout(() => toast(L("已更新为企业内部颜色标准 v2.3 正式版（32 色实库 · 27 家真实工厂 · 极简操作界面）。旧数据可在「数据备份」换回。", "Upgraded to v2.3 Release (32 real colours · 27 real factories). Prior data saved under Backup.")), 900);
})();
