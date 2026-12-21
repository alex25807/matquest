"use strict";

const DEFAULT_ALLOWED_ORIGIN = "https://alex25807.github.io";
const MAX_BODY_BYTES = 256 * 1024;

function headerMap(headers) {
  const out = {};
  if (!headers || typeof headers !== "object") return out;
  for (const [key, value] of Object.entries(headers)) {
    out[String(key).toLowerCase()] = Array.isArray(value) ? String(value[0] ?? "") : String(value ?? "");
  }
  return out;
}

function header(headers, name) {
  return headerMap(headers)[name.toLowerCase()] || "";
}

function extractToken(event) {
  const custom = header(event.headers, "x-yandex-oauth").trim();
  if (custom) return custom;
  const auth = header(event.headers, "authorization").trim();
  const match = auth.match(/^(?:OAuth|Bearer)\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

function rawBody(event) {
  if (event.body == null || event.body === "") return "";
  let raw = event.body;
  if (event.isBase64Encoded) raw = Buffer.from(raw, "base64").toString("utf8");
  return String(raw);
}

function decodeBody(event) {
  const raw = rawBody(event);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function bodyTooLarge(event) {
  const raw = rawBody(event);
  return Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES;
}

function asRev(value) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

function decideWrite(diskRev, nextRev, force) {
  if (force) return "write";
  if (diskRev > nextRev) return "stale";
  return "write";
}

function corsHeaders(origin, allowedOrigin) {
  const allowed = allowedOrigin || DEFAULT_ALLOWED_ORIGIN;
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Yandex-OAuth",
    "Access-Control-Max-Age": "86400",
  };
  if (origin === allowed) headers["Access-Control-Allow-Origin"] = allowed;
  return headers;
}

function reply(statusCode, origin, allowedOrigin, payload) {
  return {
    statusCode,
    headers: corsHeaders(origin, allowedOrigin),
    body: JSON.stringify(payload),
  };
}

function createHandler(deps) {
  const allowedOrigin = deps.allowedOrigin || DEFAULT_ALLOWED_ORIGIN;
  const fetchLoginInfo = deps.fetchLoginInfo;
  const store = deps.store;

  return async function handler(event) {
    const origin = header(event.headers, "origin");
    const method = String(event.httpMethod || "GET").toUpperCase();

    if (origin && origin !== allowedOrigin) {
      return reply(403, origin, allowedOrigin, { error: "origin" });
    }

    if (method === "OPTIONS") {
      return { statusCode: 204, headers: corsHeaders(origin, allowedOrigin), body: "" };
    }

    const token = extractToken(event);
    if (!token) return reply(401, origin, allowedOrigin, { error: "unauthorized" });

    let user;
    try {
      user = await fetchLoginInfo(token);
    } catch {
      return reply(502, origin, allowedOrigin, { error: "login" });
    }
    if (!user || !user.id) return reply(401, origin, allowedOrigin, { error: "unauthorized" });

    const userId = String(user.id);
    const userInfo = {
      id: userId,
      login: user.login ? String(user.login) : "",
      name: String(user.name || user.display_name || user.login || userId),
    };

    if (method === "GET") {
      let row;
      try {
        row = await store.get(userId);
      } catch {
        return reply(502, origin, allowedOrigin, { error: "ydb" });
      }
      if (!row) return reply(404, origin, allowedOrigin, { error: "empty", user: userInfo });
      return reply(200, origin, allowedOrigin, {
        state: row.state,
        saveRev: row.saveRev,
        updatedAt: row.updatedAt || null,
        user: userInfo,
      });
    }

    if (method === "PUT" || method === "POST") {
      if (bodyTooLarge(event)) {
        return reply(413, origin, allowedOrigin, { error: "too_large" });
      }
      const payload = decodeBody(event);
      if (!payload || typeof payload !== "object") {
        return reply(400, origin, allowedOrigin, { error: "body" });
      }
      const nextRev = asRev(payload.saveRev);
      const force = Boolean(payload.force);
      if (!payload.state || typeof payload.state !== "object") {
        return reply(400, origin, allowedOrigin, { error: "state" });
      }

      let existing;
      try {
        existing = await store.get(userId);
      } catch {
        return reply(502, origin, allowedOrigin, { error: "ydb" });
      }
      const diskRev = existing ? asRev(existing.saveRev) : 0;
      if (decideWrite(diskRev, nextRev, force) === "stale") {
        return reply(409, origin, allowedOrigin, { error: "stale", saveRev: diskRev, user: userInfo });
      }

      const state = { ...payload.state, saveRev: nextRev };
      const updatedAt = new Date().toISOString();
      try {
        await store.put(userId, nextRev, state);
      } catch {
        return reply(502, origin, allowedOrigin, { error: "ydb" });
      }
      return reply(200, origin, allowedOrigin, { ok: true, saveRev: nextRev, updatedAt, user: userInfo });
    }

    return reply(405, origin, allowedOrigin, { error: "method" });
  };
}

module.exports = {
  DEFAULT_ALLOWED_ORIGIN,
  MAX_BODY_BYTES,
  createHandler,
  corsHeaders,
  extractToken,
  decideWrite,
  asRev,
};
