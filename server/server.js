#!/usr/bin/env node
/**
 * 网页标准色参照库 — 轻量级局域网共享服务 (Zero external dependencies)
 * -----------------------------------------------------------------
 * 启动: node server/server.js [--port=3847] [--db=server/db.json]
 * 功能:
 *   1. 托管 dist/ 下的自包含 HTML 应用（默认优先最新本地版）
 *   2. 提供 JSON 持久化存储 (/api/snapshot, /api/doc) + 原子落盘
 *   3. 提供 SSE 实时推送 (/api/events)，一人修改/确认/封样，全员毫秒级同步
 *   4. 支持只读链接 (?ro=1) 与轻量角色权限校验
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

function parseArgs(argv) {
  const out = {};
  for (const a of argv.slice(2)) {
    const m = a.match(/^--([^=]+)=(.*)$/);
    if (m) out[m[1]] = m[2];
    else if (a.startsWith("--")) out[a.slice(2)] = true;
  }
  return out;
}

const COLS = ["colors", "settings", "schemes", "samples", "releases", "confirmations", "history", "feedback", "requests", "master", "suppliers", "supplierVersions"];

function loadInitialStore(rootDir, snapRel) {
  const store = {};
  COLS.forEach(c => { store[c] = {}; });
  // platform: --snap=data_platform/snapshot loads every collection folder found there (master / suppliers / settings ...)
  const snapDir = path.resolve(rootDir, snapRel || path.join("data", "snapshot"));
  const cols = fs.existsSync(snapDir) ? fs.readdirSync(snapDir).filter(d => fs.statSync(path.join(snapDir, d)).isDirectory()) : [];
  cols.forEach(col => {
    if (!store[col]) store[col] = {};
    const dir = path.join(snapDir, col);
    if (!fs.existsSync(dir)) return;
    for (const f of fs.readdirSync(dir).sort()) {
      if (!f.endsWith(".json")) continue;
      try {
        store[col][f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      } catch {}
    }
  });
  return store;
}

function resolveHtmlPath(rootDir, explicitPath) {
  if (explicitPath && fs.existsSync(explicitPath)) return explicitPath;
  const distDir = path.join(rootDir, "dist");
  if (fs.existsSync(distDir)) {
    const locals = fs.readdirSync(distDir)
      .filter(f => (f.startsWith("企业内部颜色标准查询工作台_本地版_") || f.startsWith("网页标准色参照库_本地版_")) && f.endsWith(".html"))
      .sort()
      .reverse();
    if (locals.length) return path.join(distDir, locals[0]);
    const mainHtml = path.join(distDir, "color-library.html");
    if (fs.existsSync(mainHtml)) return mainHtml;
  }
  return null;
}

function createColorServer(options = {}) {
  const rootDir = options.rootDir || path.resolve(__dirname, "..");
  const port = Number(options.port != null ? options.port : (process.env.PORT || 3847));
  const host = options.host || process.env.HOST || "0.0.0.0";
  const dbPath = path.resolve(rootDir, options.dbPath || process.env.DATA_FILE || path.join("server", "db.json"));
  const htmlPath = resolveHtmlPath(rootDir, options.htmlPath || process.env.HTML_FILE);

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  let dbState;
  if (fs.existsSync(dbPath)) {
    try {
      dbState = JSON.parse(fs.readFileSync(dbPath, "utf8"));
    } catch {
      dbState = null;
    }
  }
  if (!dbState || typeof dbState !== "object" || !dbState.store) {
    dbState = {
      version: "3.0",
      updatedAt: new Date().toISOString(),
      store: loadInitialStore(rootDir, options.snapDir || process.env.SNAP_DIR)
    };
    fs.writeFileSync(dbPath, JSON.stringify(dbState, null, 2), "utf8");
  }
  COLS.forEach(c => { if (!dbState.store[c]) dbState.store[c] = {}; });

  const sseClients = new Set();

  function persist() {
    dbState.updatedAt = new Date().toISOString();
    const tmp = dbPath + "." + process.pid + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(dbState, null, 2), "utf8");
    fs.renameSync(tmp, dbPath);
  }

  function broadcast(evt) {
    const payload = `data: ${JSON.stringify(evt)}\n\n`;
    for (const res of sseClients) {
      try { res.write(payload); } catch { sseClients.delete(res); }
    }
  }

  function sendJson(res, status, obj) {
    const body = JSON.stringify(obj);
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*"
    });
    res.end(body);
  }

  function readBody(req, maxBytes = 12 * 1024 * 1024) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let total = 0;
      req.on("data", chunk => {
        total += chunk.length;
        if (total > maxBytes) {
          reject(Object.assign(new Error("Payload too large"), { status: 413 }));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on("end", () => {
        try {
          resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
        } catch {
          reject(Object.assign(new Error("Invalid JSON"), { status: 400 }));
        }
      });
      req.on("error", reject);
    });
  }

  const server = http.createServer(async (req, res) => {
    const parsed = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const p = parsed.pathname;

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type,X-CL-User,X-CL-Role"
      });
      res.end();
      return;
    }

    if (req.method === "GET" && p === "/api/ping") {
      return sendJson(res, 200, {
        ok: true,
        mode: "intranet-server",
        version: "3.0",
        clients: sseClients.size,
        updatedAt: dbState.updatedAt,
        colorsCount: Object.keys(dbState.store.colors || {}).length
      });
    }

    if (req.method === "GET" && p === "/api/snapshot") {
      return sendJson(res, 200, {
        ok: true,
        version: dbState.version,
        updatedAt: dbState.updatedAt,
        store: dbState.store
      });
    }

    if (req.method === "GET" && p === "/api/events") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "Access-Control-Allow-Origin": "*"
      });
      res.write(`data: ${JSON.stringify({ type: "connected", clients: sseClients.size + 1, updatedAt: dbState.updatedAt })}\n\n`);
      sseClients.add(res);
      req.on("close", () => sseClients.delete(res));
      return;
    }

    if (req.method === "POST" && p === "/api/doc") {
      try {
        const body = await readBody(req);
        const role = String(body.role || req.headers["x-cl-role"] || "editor");
        const col = String(body.col || "").trim();
        const op = String(body.op || "set");
        if (!col) return sendJson(res, 400, { ok: false, error: "missing_col" });
        const canWrite = role !== "viewer";
        const isFeedbackOrReq = col === "feedback" || col === "requests" || col === "confirmations" || col.startsWith("data/users/");
        if (!canWrite || (role === "reviewer" && !isFeedbackOrReq)) {
          return sendJson(res, 403, { ok: false, error: "permission_denied", code: "permission_denied" });
        }
        if (!dbState.store[col]) dbState.store[col] = {};
        let id = body.id ? String(body.id) : ("s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
        const incoming = body.data && typeof body.data === "object" ? body.data : {};
        if (op === "update" && dbState.store[col][id]) {
          dbState.store[col][id] = Object.assign({}, dbState.store[col][id], incoming);
        } else {
          dbState.store[col][id] = incoming;
        }
        persist();
        broadcast({ type: "change", col, id, op, by: body.userId || req.headers["x-cl-user"] || "", updatedAt: dbState.updatedAt });
        return sendJson(res, 200, { ok: true, id, updatedAt: dbState.updatedAt });
      } catch (e) {
        return sendJson(res, e.status || 500, { ok: false, error: e.message || "server_error" });
      }
    }

    if (req.method === "DELETE" && p === "/api/doc") {
      const role = String(req.headers["x-cl-role"] || parsed.searchParams.get("role") || "editor");
      const col = parsed.searchParams.get("col") || "";
      const id = parsed.searchParams.get("id") || "";
      if (!col || !id) return sendJson(res, 400, { ok: false, error: "missing_params" });
      if (role === "viewer" || (role === "reviewer" && col !== "feedback" && col !== "confirmations")) {
        return sendJson(res, 403, { ok: false, error: "permission_denied", code: "permission_denied" });
      }
      if (dbState.store[col] && Object.prototype.hasOwnProperty.call(dbState.store[col], id)) {
        delete dbState.store[col][id];
        persist();
        broadcast({ type: "change", col, id, op: "delete", updatedAt: dbState.updatedAt });
      }
      return sendJson(res, 200, { ok: true, updatedAt: dbState.updatedAt });
    }

    if (req.method === "POST" && p === "/api/import-backup") {
      try {
        const body = await readBody(req);
        const role = String(body.role || req.headers["x-cl-role"] || "editor");
        if (role === "viewer" || role === "reviewer") {
          return sendJson(res, 403, { ok: false, error: "permission_denied", code: "permission_denied" });
        }
        const incoming = body.store || {};
        const mergeMode = body.mode === "replace" ? "replace" : "merge";
        let mergedCount = 0;
        for (const col of Object.keys(incoming)) {
          if (!incoming[col] || typeof incoming[col] !== "object") continue;
          if (mergeMode === "replace" || !dbState.store[col]) dbState.store[col] = {};
          for (const id of Object.keys(incoming[col])) {
            dbState.store[col][id] = incoming[col][id];
            mergedCount++;
          }
        }
        persist();
        broadcast({ type: "change", col: "*", op: "import", updatedAt: dbState.updatedAt });
        return sendJson(res, 200, { ok: true, mergedCount, updatedAt: dbState.updatedAt });
      } catch (e) {
        return sendJson(res, e.status || 500, { ok: false, error: e.message || "import_error" });
      }
    }

    if (req.method === "GET" && !p.startsWith("/api/")) {
      const target = resolveHtmlPath(rootDir, htmlPath);
      const base = target ? "/" + path.basename(target) : "";
      let decP = p; try { decP = decodeURIComponent(p); } catch {}
      if (p === "/" || p === "/index.html" || p === "/color-library.html" || (base && decP === base)) {
        if (!target || !fs.existsSync(target)) {
          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("dist HTML not built yet. Run: python3 scripts/build.py --local");
          return;
        }
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store"
        });
        fs.createReadStream(target).pipe(res);
        return;
      }
    }

    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: "not_found" }));
  });

  const keepAlive = setInterval(() => {
    for (const res of sseClients) {
      try { res.write(": keepalive\n\n"); } catch { sseClients.delete(res); }
    }
  }, 25000);
  if (keepAlive.unref) keepAlive.unref();

  return {
    server,
    dbPath,
    getState: () => dbState,
    start: () => new Promise(resolve => {
      server.listen(port, host, () => {
        const addr = server.address();
        resolve({ port: addr.port, host, dbPath, htmlPath: resolveHtmlPath(rootDir, htmlPath) });
      });
    }),
    stop: () => new Promise(resolve => {
      clearInterval(keepAlive);
      for (const res of sseClients) { try { res.end(); } catch {} }
      sseClients.clear();
      server.close(() => resolve());
    })
  };
}

if (require.main === module) {
  const args = parseArgs(process.argv);
  const srv = createColorServer({
    port: args.port != null ? Number(args.port) : undefined,
    host: args.host || undefined,
    dbPath: args.db || undefined,
    htmlPath: args.html || undefined,
    snapDir: args.snap || undefined
  });
  srv.start().then(info => {
    console.log(`[ColorLibrary Server v3.0] Listening at http://localhost:${info.port}`);
    console.log(`  Read-Only Share URL: http://localhost:${info.port}/?ro=1`);
    console.log(`  Database File: ${info.dbPath}`);
    console.log(`  Serving HTML: ${info.htmlPath || "(none)"}`);
  });
}

module.exports = { createColorServer };
