#!/usr/bin/env python3
"""Build the 「企业内部颜色标准查询工作台」 offline single-file HTML.
Usage:  python3 scripts/build_platform.py
Output: index.html
"""
import os, sys, json, glob, datetime, base64
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(R, p), encoding='utf8').read()

def lib(p):
    nm = os.path.join(R, 'node_modules', p)
    vd = os.path.join(R, 'vendor', os.path.basename(p))
    t = nm if os.path.exists(nm) else vd
    if not os.path.exists(t):
        raise FileNotFoundError(f'missing JS bundle {p} (checked {nm} and {vd})')
    return open(t, encoding='utf8').read().replace('</script', '<\\/script')

def script(s):
    return '<script>\n' + s.replace('</script', '<\\/script') + '\n</script>\n'

day = datetime.date.today().isoformat()
data = {}
for col in ['master', 'suppliers', 'settings', 'samples']:
    data[col] = [{"id": os.path.basename(f)[:-5], "data": json.load(open(f, encoding='utf8'))}
                 for f in sorted(glob.glob(os.path.join(R, f'data_platform/snapshot/{col}/*.json')))]
data['supplierVersions'] = []
assert data['master'] and data['settings'], 'run: node scripts/gen_seed_platform.js first'
# edition: bump when the built-in data itself changes (e.g. 标准 V1.0 定稿). A browser holding data from an older
# edition switches to the new built-in data once; its old data is kept under KEY-before-<edition> and can be restored.
EDITION = "color-standard-hub-v2.3-sanitized"
snap = {"id": "color-standard-hub", "edition": EDITION, "date": day, "data": data}
std = next(d['data'] for d in data['settings'] if d['id'] == 'standards')
# 完整版（演示）：四套色卡拟定方案，只在页面上切换显示，不写进本机数据
FULL = {'refs': {}, 'cards': {}, 'date': day}
_hb2id = {m['data']['hb']: m['id'] for m in data['master']}
for k in json.load(open(os.path.join(R, 'data_platform/naming/cards_v1_before_pending.json'), encoding='utf8')):
    mid = _hb2id.get(k['code'])
    if not mid: continue
    src = '完整版（演示）· 四套色卡拟定方案'
    hard = dict(system='RAL', code=k['r'], status='confirmed', alt=[], source=k.get('rSrc') or src)
    tex = dict(system='TCX', code=k['t'], status='confirmed', alt=[], source=src)
    if k.get('v10T') and k['v10T'] != k['t']: tex.update(alt=[k['v10T']], altNote='V1.0 原号')
    FULL['refs'][mid] = dict(hard=hard, coated=dict(system='PMC', code=k['c'], status='confirmed', alt=[], source=src),
                             uncoated=dict(system='PMU', code=k['u'], status='confirmed', alt=[], source=src), textile=tex)
    FULL['cards'][k['code']] = dict(ral=k['r'], ralName=k['rName'], ralHex=k['rHex'], tcx=k['t'], tcxName=k['tName'], tcxHex=k['tHex'],
                                    pmc=k['c'], pmcHex=k['cHex'], pmcNote=k.get('cNote', ''), pmu=k['u'], pmuHex=k['uHex'], pmuNote=k.get('uNote', ''), ralSrc=k.get('rSrc', ''))

# reuse the v4 local runtime (localStorage + LAN server sync), adapted to the platform collections
rt = rd('src/local-runtime.js')
patches = [
    ('if(!incoming||typeof incoming!=="object"||!incoming.colors) throw new Error("invalid_backup");',
     'if(!incoming||typeof incoming!=="object"||!(incoming.master||incoming.suppliers||incoming.colors)) throw new Error("invalid_backup");'),
    ('var nc=(SNAP.data&&SNAP.data.colors?SNAP.data.colors.length:0);',
     'var nc=(SNAP.data&&SNAP.data.master?SNAP.data.master.length:0);'),
    ("b.innerHTML='<b>只读分享视图 (?ro=1)</b>：当前链接仅用于研发/供应商/买手查阅标准色号、对比材质表现并下载专属色卡，不能修改库内标准数据。 <button type=\"button\" class=\"linkbtn\" id=\"localExitRo\">切换为工作模式</button>';",
     "var en=lsGet('hbp-lang','zh')==='en';\n    if(IS_RO){\n      b.innerHTML=en?'<b>Read-Only View (?ro=1)</b>: View standards and export cards only; edits disabled. <button type=\"button\" class=\"linkbtn\" id=\"localExitRo\">Switch to Edit Mode</button>':'<b>只读分享视图 (?ro=1)</b>：当前链接仅用于研发/供应商/买手查阅标准色号、对比材质表现并下载专属色卡，不能修改库内标准数据。 <button type=\"button\" class=\"linkbtn\" id=\"localExitRo\">切换为工作模式</button>';"),
    ("if(IS_RO){\n      var en=lsGet('hbp-lang','zh')==='en';\n    if(IS_RO){", "if(IS_RO){\n      var en=lsGet('hbp-lang','zh')==='en';"),
    ("b.innerHTML='<b>内网共享</b> · 已连接局域网实时同步，修改自动保存 <span class=\"hint\">· 加 <code>?ro=1</code> 可分享只读页</span>';",
     "b.innerHTML=(lsGet('hbp-lang','zh')==='en')?'<b>LAN Shared</b> · Real-time sync enabled <span class=\"hint\">· append <code>?ro=1</code> for read-only link</span>':'<b>内网共享</b> · 已连接局域网实时同步，修改自动保存 <span class=\"hint\">· 加 <code>?ro=1</code> 可分享只读页</span>';"),
    ("'<b>离线单机版</b>（已内置 '+nc+' 个公司主推色 · 本机修改自动存浏览器，可用 <b>管理 → 备份/同步</b> 迁移） <button type=\"button\" class=\"linkbtn\" id=\"localReset\">恢复初始</button>'",
     "((lsGet('hbp-lang','zh')==='en')?('<b>Offline Standalone</b> ('+nc+' Master colours · saved in this browser; use <b>Backup</b> to migrate)'):('<b>离线单机版</b>（初始数据：标准色库 '+nc+' 色 · 修改自动保存在本机浏览器，换电脑前请用右上角「数据备份」导出）'))"),
    ('  document.addEventListener("DOMContentLoaded",function(){',
     '  window.__refreshRuntimeBanner=updateBanner;\n  document.addEventListener("DOMContentLoaded",function(){'),
    ('version:"3.0",', 'version:"1.0",'),
    # fixed storage key: upgrading the HTML keeps everyone's local data; adopt data saved by earlier test builds once
    ('var KEY="cl-local-db-"+SNAP.id;',
     'var KEY="cl-local-db-"+SNAP.id;\n  try{ if(localStorage.getItem(KEY)==null){ var olds=[]; for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf("cl-local-db-v5-")===0) olds.push(k); } olds.sort(); if(olds.length) localStorage.setItem(KEY, localStorage.getItem(olds[olds.length-1])); } }catch(e){}'),
    ('  if(!store){\n    store={};',
     '  var ED=SNAP.edition||"", EDK=KEY+"-edition", BKK=KEY+"-before-"+ED;\n'
     '  try{ if(store && ED && localStorage.getItem(EDK)!==ED){ localStorage.setItem(BKK, JSON.stringify(store)); store=null; window.__dataUpgraded=ED; } }catch(e){}\n'
     '  window.__restoreBefore = localStorage.getItem(BKK) ? function(){ try{ localStorage.setItem(KEY, localStorage.getItem(BKK)); localStorage.setItem(EDK, ED); }catch(e){} location.reload(); } : null;\n'
     '  if(!store){\n    store={};'),
    ('  var serverMode=false, serverReady=null,',
     '  try{ if(ED && localStorage.getItem(EDK)!==ED){ localStorage.setItem(EDK, ED); localStorage.setItem(KEY, JSON.stringify(store)); } }catch(e){}\n  var serverMode=false, serverReady=null,'),
    ('r.onclick=function(){ if(r.dataset.armed){ window.__localReset(); } else { r.dataset.armed="1"; r.textContent="再点一次确认重置"; } };',
     'if(r) r.onclick=function(){ if(r.dataset.armed){ window.__localReset(); } else { r.dataset.armed="1"; r.textContent="再点一次确认重置"; } };'),
]
for a, b in patches:
    if a not in rt:
        raise SystemExit('runtime patch anchor not found: ' + a[:60])
    rt = rt.replace(a, b, 1)
rt = rt.replace('var r=document.getElementById("localReset");\n      if(r) if(r)', 'var r=document.getElementById("localReset");\n      if(r)')

app = '(function(){\n"use strict";\n' + '\n'.join(rd(f'platform/{os.path.basename(f)}') for f in sorted(glob.glob(os.path.join(R, 'platform/0*.js')))) + '\n})();'

head = ('<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<title>企业内部颜色标准查询工作台 · Color Standard Hub</title>\n'
        '<script>window.__SNAPSHOT__=' + json.dumps(snap, ensure_ascii=False).replace('</', '<\\/') + ';</script>\n'
        + script(rt)
        + '<script>' + lib('xlsx-js-style/dist/xlsx.bundle.js') + '</script>\n'
        + '<script>' + lib('pptxgenjs/dist/pptxgen.bundle.js') + '</script>\n'
        + '</head>\n<body>\n')
coll_path = os.path.join(R, 'data_platform/purchasing_collection.json')
coll_js = rd('data_platform/purchasing_collection.json') if os.path.exists(coll_path) else 'null'
body = (rd('platform/shell.html')
        + script(rd('src/physical-catalog.js'))
        + script(rd('src/pantone-cu.js'))
        + script(rd('src/company-data.js'))
        + script('window.CL_ANCHOR=' + rd('data_platform/anchor_20261123.json') + ';')
        + script('window.__HB_NAMING__=' + rd('data_platform/naming/naming_v1.json') + ';')
        + script('window.__HB_FTY_SKUS__=' + rd('data_platform/naming/factory_skus_v1.json') + ';')
        + script('window.__HB_COLLECTION__=' + coll_js + ';')
        + script('window.__HB_FULL__=' + json.dumps(FULL, ensure_ascii=False) + ';')
        + script('window.__HB5_DEFAULT_STD__=' + json.dumps(std, ensure_ascii=False) + ';')
        + script('window.__BRAND_LOGO__=' + json.dumps('data:image/svg+xml;base64,' + base64.b64encode(rd('data_platform/brand/logo.svg').encode()).decode()) + ';')
        + script(app))
out = head + body + '</body>\n</html>\n'
fn = 'index.html'
open(os.path.join(R, fn), 'w', encoding='utf8').write(out)
print(fn, len(out.encode()), 'bytes', '| master', len(data['master']), '| suppliers', len(data['suppliers']))
