const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");
const { getTenantSchemaName } = require("../lib/requestContext");

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required for v2 backend.");
}

const pool = new Pool({
  connectionString,
  ssl: process.env.PGSSLMODE === "disable" ? false : { rejectUnauthorized: false },
});

const SCHEMA_RE = /^tenant_[a-z0-9_]+$/;

async function query(text, params = []) {
  const schemaName = getTenantSchemaName();
  if (schemaName && SCHEMA_RE.test(schemaName)) {
    const client = await pool.connect();
    try {
      await client.query(`SET search_path TO "${schemaName}", public`);
      const result = await client.query(text, params);
      return result;
    } finally {
      client.release();
    }
  }
  return pool.query(text, params);
}

async function getOne(text, params = []) {
  const result = await query(text, params);
  return result.rows[0];
}

async function getMany(text, params = []) {
  const result = await query(text, params);
  return result.rows;
}

async function migrate() {
  const schemaPath = path.join(__dirname, "schema-saas.sql");
  const raw = fs.readFileSync(schemaPath, "utf8");
  const statements = raw
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);

  for (const statement of statements) {
    await pool.query(statement);
  }
}

module.exports = {
  pool,
  query,
  getOne,
  getMany,
  migrate,
};
