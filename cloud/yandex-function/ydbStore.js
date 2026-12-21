"use strict";

/**
 * One save document per Yandex user id.
 * Auth: MetadataAuthService of the function's service account — no keys in this file.
 * Table: YDB_TABLE or matquest_saves (so the neon-english database can be reused).
 */

const DEFAULT_TABLE = "matquest_saves";

function tableName() {
  const raw = process.env.YDB_TABLE || DEFAULT_TABLE;
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(raw)) {
    throw new Error("YDB_TABLE must be a simple SQL identifier");
  }
  return raw;
}

function asNumber(value) {
  if (value == null) return 0;
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "object" && typeof value.toNumber === "function") return value.toNumber();
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function itemText(item) {
  if (!item || typeof item !== "object") return "";
  if (item.nullFlagValue != null) return "";
  return item.textValue || item.bytesValue || "";
}

function itemUint(item) {
  if (!item || typeof item !== "object") return 0;
  if (item.nullFlagValue != null) return 0;
  if (item.uint64Value != null) return asNumber(item.uint64Value);
  if (item.int64Value != null) return asNumber(item.int64Value);
  if (item.uint32Value != null) return asNumber(item.uint32Value);
  return 0;
}

function itemTime(item) {
  if (!item || typeof item !== "object") return null;
  if (item.nullFlagValue != null) return null;
  const raw = item.timestampValue ?? item.datetimeValue ?? item.textValue;
  if (raw == null || raw === "") return null;
  if (typeof raw === "string") {
    const parsed = Date.parse(raw);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : raw;
  }
  const n = asNumber(raw);
  if (!n) return null;
  // YDB Timestamp is microseconds since epoch when returned as a number.
  const ms = n > 1e12 ? n / 1000 : n;
  return new Date(ms).toISOString();
}

function parseRow(resultSets) {
  const rows = resultSets && resultSets[0] && resultSets[0].rows;
  if (!rows || !rows.length) return null;
  const items = rows[0].items || [];
  const saveRev = itemUint(items[1]);
  const raw = itemText(items[2]);
  let state = null;
  try {
    state = raw ? JSON.parse(raw) : null;
  } catch {
    state = null;
  }
  if (!state || typeof state !== "object") return null;
  return { state, saveRev, updatedAt: itemTime(items[3]) };
}

async function initDriver() {
  const { Driver, MetadataAuthService } = require("ydb-sdk");
  const endpoint = process.env.YDB_ENDPOINT || process.env.ENDPOINT;
  const database = process.env.YDB_DATABASE || process.env.DATABASE;
  if (!endpoint || !database) {
    throw new Error("YDB_ENDPOINT and YDB_DATABASE must be set on the function");
  }
  const driver = new Driver({
    endpoint,
    database,
    authService: new MetadataAuthService(),
  });
  const timeout = 10000;
  if (!(await driver.ready(timeout))) {
    throw new Error(`YDB driver was not ready in ${timeout}ms`);
  }
  return driver;
}

function createYdbStore() {
  let driverPromise = null;
  const getDriver = () => {
    if (!driverPromise) driverPromise = initDriver();
    return driverPromise;
  };

  return {
    async get(userId) {
      const { TypedValues } = require("ydb-sdk");
      const driver = await getDriver();
      const table = tableName();
      return driver.tableClient.withSession(async (session) => {
        const query = `
          DECLARE $user_id AS Utf8;
          SELECT user_id, save_rev, state_json, updated_at FROM ${table} WHERE user_id = $user_id;
        `;
        const { resultSets } = await session.executeQuery(query, {
          $user_id: TypedValues.utf8(userId),
        });
        return parseRow(resultSets);
      });
    },

    async put(userId, saveRev, state) {
      const { TypedValues } = require("ydb-sdk");
      const driver = await getDriver();
      const json = JSON.stringify(state);
      const table = tableName();
      return driver.tableClient.withSession(async (session) => {
        const query = `
          DECLARE $user_id AS Utf8;
          DECLARE $save_rev AS Uint64;
          DECLARE $state_json AS Utf8;
          DECLARE $updated_at AS Timestamp;
          UPSERT INTO ${table} (user_id, save_rev, state_json, updated_at)
          VALUES ($user_id, $save_rev, $state_json, $updated_at);
        `;
        await session.executeQuery(query, {
          $user_id: TypedValues.utf8(userId),
          $save_rev: TypedValues.uint64(saveRev),
          $state_json: TypedValues.utf8(json),
          $updated_at: TypedValues.timestamp(new Date()),
        });
      });
    },
  };
}

module.exports = { createYdbStore, parseRow, tableName, DEFAULT_TABLE };
