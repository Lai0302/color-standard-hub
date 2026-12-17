/* 本地版 & 内网共享运行环境：
 * - file:// 单机模式：用浏览器本地存储代替线上数据库，零外部网络请求，断网可用；
 * - http(s):// 局域网共享模式：自动探测同源 /api/ping，连上 node server/server.js 后切换为全员实时同步 (SSE + 原子 JSON 落盘)；
 * - 支持 ?ro=1 只读分享链接，以及全量 .json 协同备份导入/导出。
 */
(function(){
  try{ if(!localStorage.getItem("cl-lang")) localStorage.setItem("cl-lang","zh"); }catch(e){}
  var SNAP=window.__SNAPSHOT__||{id:"v3",date:new Date().toISOString().slice(0,10),data:{colors:[],settings:[],schemes:[]}};
  var KEY="cl-local-db-"+SNAP.id;
  var IS_HTTP=/^https?:$/i.test(location.protocol);
  var IS_RO=/[?&](ro|readonly)(?:=1|=true|&|$)/i.test(location.search);

  function lsGet(k,def){ try{ var v=localStorage.getItem(k); return v==null?def:v; }catch(e){ return def; } }
  function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }

  var uid=lsGet("cl-user-id","");
  if(!uid){ uid="u"+Date.now().toString(36)+Math.random().toString(36).slice(2,6); lsSet("cl-user-id",uid); }
  var uname=lsGet("cl-user-name","");
  var urole=IS_RO?"viewer":(lsGet("cl-user-role","admin")||"admin");
  var ROLE_LABELS={admin:"管理员 / QA",reviewer:"评审员 (仅评论/确认)",buyer:"买手 Buyer",purchasing:"采购",dev:"开发 / PM",content:"内容组",viewer:"只读访客"};

  var store=null;
  try{ store=JSON.parse(lsGet(KEY,"null")); }catch(e){}
  if(!store){
    store={};
    Object.keys(SNAP.data||{}).forEach(function(c){
      store[c]={};
      (SNAP.data[c]||[]).forEach(function(d){ store[c][d.id]=d.data; });
    });
  }
  var serverMode=false, serverReady=null, sse=null, syncTimer=null;
  var listeners=[], docL=[], clone=function(x){ return x===undefined?undefined:JSON.parse(JSON.stringify(x)); };
  var save=function(){ if(!serverMode){ try{ localStorage.setItem(KEY,JSON.stringify(store)); }catch(e){} } };
  var snapOf=function(col){
    return {
      docs:Object.keys(store[col]||{}).map(function(id){ return {id:id,data:function(){ return clone(store[col][id]); }}; }),
      metadata:{fromCache:false}
    };
  };
  var dsnap=function(col,id){
    var has=!!(store[col]&&store[col][id]);
    return {exists:has,id:id,data:function(){ return has?clone(store[col][id]):undefined; }};
  };
  var fire=function(col,skipSave){
    if(!skipSave) save();
    setTimeout(function(){
      listeners.filter(function(l){ return col==="*" || l.col===col; }).forEach(function(l){ l.fn(snapOf(l.col)); });
      docL.filter(function(l){ return col==="*" || l.col===col; }).forEach(function(l){ l.fn(dsnap(l.col,l.id)); });
    },0);
  };

  async function apiPingAndInit(){
    if(!IS_HTTP) return false;
    try{
      var ac=typeof AbortController!=="undefined"?new AbortController():null;
      var tm=ac?setTimeout(function(){ ac.abort(); },1200):null;
      var res=await fetch("/api/ping",{cache:"no-store",signal:ac?ac.signal:undefined});
      if(tm) clearTimeout(tm);
      if(!res.ok) return false;
      var info=await res.json();
      if(!info||!info.ok) return false;
      var sr=await fetch("/api/snapshot",{cache:"no-store"});
      if(!sr.ok) return false;
      var sj=await sr.json();
      if(sj&&sj.ok&&sj.store){
        store=sj.store;
        serverMode=true;
        updateBanner();
        startSSE();
        return true;
      }
    }catch(e){}
    return false;
  }

  function startSSE(){
    if(sse || !IS_HTTP || typeof EventSource==="undefined") return;
    try{
      sse=new EventSource("/api/events");
      sse.onmessage=function(ev){
        try{
          var msg=JSON.parse(ev.data||"{}");
          if(msg.type==="change"){
            clearTimeout(syncTimer);
            syncTimer=setTimeout(pullSnapshot,80);
          }
        }catch(e){}
      };
    }catch(e){}
  }

  async function pullSnapshot(){
    try{
      var r=await fetch("/api/snapshot",{cache:"no-store"});
      if(!r.ok) return;
      var j=await r.json();
      if(j&&j.ok&&j.store){ store=j.store; fire("*",true); }
    }catch(e){}
  }

  function effectiveRole(){ return IS_RO ? "viewer" : urole; }
  function canEditRole(){ return effectiveRole()!=="viewer" && effectiveRole()!=="reviewer"; }
  function canWriteRole(){ return effectiveRole()!=="viewer"; }

  function errPerm(){ var e=new Error("permission_denied"); e.code="permission_denied"; return e; }

  async function serverWrite(col,id,op,data){
    var r=await fetch("/api/doc",{
      method:"POST",
      headers:{"Content-Type":"application/json","X-CL-User":encodeURIComponent(uname||uid),"X-CL-Role":effectiveRole()},
      body:JSON.stringify({col:col,id:id,op:op,data:data,userId:uid,role:effectiveRole()})
    });
    if(r.status===403) throw errPerm();
    if(!r.ok) throw new Error("server_write_failed");
    return await r.json();
  }

  async function serverDel(col,id){
    var r=await fetch("/api/doc?col="+encodeURIComponent(col)+"&id="+encodeURIComponent(id)+"&role="+encodeURIComponent(effectiveRole()),{
      method:"DELETE",
      headers:{"X-CL-User":encodeURIComponent(uname||uid),"X-CL-Role":effectiveRole()}
    });
    if(r.status===403) throw errPerm();
    if(!r.ok) throw new Error("server_delete_failed");
  }

  function ensureReady(){
    if(!serverReady) serverReady=apiPingAndInit();
    return serverReady;
  }

  var coll=function(col){
    return {
      onSnapshot:function(fn){
        listeners.push({col:col,fn:fn});
        ensureReady().then(function(){ fn(snapOf(col)); });
        return function(){ listeners=listeners.filter(function(x){ return x.fn!==fn; }); };
      },
      doc:function(id){
        return {
          id:id,
          onSnapshot:function(fn){
            docL.push({col:col,id:id,fn:fn});
            ensureReady().then(function(){ fn(dsnap(col,id)); });
            return function(){ docL=docL.filter(function(x){ return x.fn!==fn; }); };
          },
          get:async function(){ await ensureReady(); return dsnap(col,id); },
          set:async function(d){
            await ensureReady();
            var payload=clone(d);
            if(serverMode) await serverWrite(col,id,"set",payload);
            else if(!canWriteRole() || (!canEditRole() && col!=="feedback" && col!=="requests" && col!=="confirmations" && col.indexOf("data/users/")!==0)) throw errPerm();
            store[col]=store[col]||{}; store[col][id]=payload;
            fire(col);
          },
          update:async function(d){
            await ensureReady();
            var payload=clone(d);
            if(serverMode) await serverWrite(col,id,"update",payload);
            else if(!canWriteRole() || (!canEditRole() && col!=="feedback" && col!=="requests" && col!=="confirmations" && col.indexOf("data/users/")!==0)) throw errPerm();
            store[col]=store[col]||{};
            store[col][id]=Object.assign({},store[col][id]||{},payload);
            fire(col);
          },
          delete:async function(){
            await ensureReady();
            if(serverMode) await serverDel(col,id);
            else if(!canEditRole()) throw errPerm();
            if(store[col]) delete store[col][id];
            fire(col);
          }
        };
      },
      add:async function(d){
        await ensureReady();
        var id="l"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
        var payload=clone(d);
        if(serverMode){ var res=await serverWrite(col,id,"set",payload); if(res&&res.id) id=res.id; }
        else if(!canWriteRole() || (!canEditRole() && col!=="feedback" && col!=="requests" && col!=="confirmations")) throw errPerm();
        store[col]=store[col]||{}; store[col][id]=payload;
        fire(col);
        return {id:id};
      },
      where:function(f,op,v){
        return {
          get:async function(){
            await ensureReady();
            return {docs:Object.keys(store[col]||{}).filter(function(id){ return store[col][id][f]===v; }).map(function(id){ return {id:id,data:function(){ return clone(store[col][id]); }}; })};
          }
        };
      }
    };
  };

  var db={collection:coll};
  var user={
    isOwner:async function(){ await ensureReady(); return canEditRole(); },
    canEdit:async function(){ await ensureReady(); return canEditRole(); },
    can:async function(){ await ensureReady(); return canWriteRole(); },
    id:async function(){ return uid; },
    me:async function(){ return {id:uid,name:uname||ROLE_LABELS[effectiveRole()]||"",role:effectiveRole(),guest:effectiveRole()==="viewer"}; },
    profiles:async function(ids){
      var o={};
      (ids||[]).forEach(function(i){
        o[i]={id:i,name:(i===uid?(uname||ROLE_LABELS[effectiveRole()]||"当前成员"):"")};
      });
      return o;
    },
    search:async function(){ return []; }
  };
  var downloads={
    __local:true,
    save:async function(o){
      var b=o.data instanceof Blob?o.data:new Blob([o.data]);
      var u=URL.createObjectURL(b);
      var a=document.createElement("a");
      a.href=u; a.download=o.filename||"download";
      document.body.appendChild(a); a.click();
      setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); },2000);
    }
  };
  window.claude={ use:async function(n){ return n==="db"?db:n==="user"?user:n==="downloads"?downloads:null; } };
  window.__localReset=function(){ try{ localStorage.removeItem(KEY); }catch(e){} location.reload(); };

  window.__CL_RUNTIME__={
    isServer:function(){ return serverMode; },
    isReadOnly:function(){ return IS_RO || effectiveRole()==="viewer"; },
    isRoLink:function(){ return IS_RO; },
    getUser:function(){ return {id:uid,name:uname,role:effectiveRole(),rawRole:urole,roleLabel:ROLE_LABELS[effectiveRole()]||effectiveRole()}; },
    ROLE_LABELS:ROLE_LABELS,
    setUser:function(name,role){
      if(typeof name==="string"){ uname=name.trim(); lsSet("cl-user-name",uname); }
      if(role && ROLE_LABELS[role]){ urole=role; lsSet("cl-user-role",urole); }
      location.reload();
    },
    exportBackup:function(){
      return JSON.stringify({
        type:"color-library-backup",
        version:"3.0",
        exportedAt:new Date().toISOString(),
        by:uname||uid,
        store:store
      },null,2);
    },
    importBackup:async function(rawJson,mode){
      var parsed=typeof rawJson==="string"?JSON.parse(rawJson):rawJson;
      var incoming=parsed&&parsed.store?parsed.store:parsed;
      if(!incoming||typeof incoming!=="object"||!incoming.colors) throw new Error("invalid_backup");
      var replace=mode==="replace";
      var n=0;
      if(serverMode){
        var res=await fetch("/api/import-backup",{
          method:"POST",
          headers:{"Content-Type":"application/json","X-CL-User":encodeURIComponent(uname||uid),"X-CL-Role":effectiveRole()},
          body:JSON.stringify({store:incoming,mode:replace?"replace":"merge",role:effectiveRole()})
        });
        if(res.status===403) throw errPerm();
        if(!res.ok) throw new Error("import_failed");
        var j=await res.json(); n=j.mergedCount||0;
        await pullSnapshot();
      } else {
        Object.keys(incoming).forEach(function(col){
          if(!incoming[col]||typeof incoming[col]!=="object") return;
          if(replace || !store[col]) store[col]={};
          Object.keys(incoming[col]).forEach(function(id){ store[col][id]=clone(incoming[col][id]); n++; });
        });
        fire("*");
      }
      return n;
    }
  };

  function updateBanner(){
    var b=document.getElementById("localNoteBanner");
    if(!b) return;
    if(IS_RO){
      b.innerHTML='<b>只读分享视图 (?ro=1)</b>：当前链接仅用于研发/供应商/买手查阅标准色号、对比材质表现并下载专属色卡，不能修改库内标准数据。 <button type="button" class="linkbtn" id="localExitRo">切换为工作模式</button>';
      var ex=document.getElementById("localExitRo");
      if(ex) ex.onclick=function(){ var u=new URL(location.href); u.searchParams.delete("ro"); u.searchParams.delete("readonly"); location.href=u.toString(); };
    } else if(serverMode){
      b.innerHTML='<b>内网共享</b> · 已连接局域网实时同步，修改自动保存 <span class="hint">· 加 <code>?ro=1</code> 可分享只读页</span>';
    } else {
      var nc=(SNAP.data&&SNAP.data.colors?SNAP.data.colors.length:0);
      b.innerHTML='<b>离线单机版</b>（已内置 '+nc+' 个公司主推色 · 本机修改自动存浏览器，可用 <b>管理 → 备份/同步</b> 迁移） <button type="button" class="linkbtn" id="localReset">恢复初始</button>';
      var r=document.getElementById("localReset");
      if(r) r.onclick=function(){ if(r.dataset.armed){ window.__localReset(); } else { r.dataset.armed="1"; r.textContent="再点一次确认重置"; } };
    }
  }

  document.addEventListener("DOMContentLoaded",function(){
    var b=document.createElement("div"); b.className="local-note"; b.id="localNoteBanner";
    var w=document.querySelector(".wrap"); if(w) w.insertBefore(b,w.firstChild);
    updateBanner();
    ensureReady();
  });
})();
