/**
 * Request-scoped tenant context using AsyncLocalStorage.
 * Enables tenant-aware DB queries without passing req everywhere.
 */
const { AsyncLocalStorage } = require("async_hooks");

const asyncLocalStorage = new AsyncLocalStorage();

function runWithTenant(tenant, fn) {
  return asyncLocalStorage.run({ tenant }, fn);
}

function getTenant() {
  const store = asyncLocalStorage.getStore();
  return store?.tenant ?? null;
}

function getTenantSchemaName() {
  const tenant = getTenant();
  return tenant?.schemaName ?? null;
}

module.exports = {
  asyncLocalStorage,
  runWithTenant,
  getTenant,
  getTenantSchemaName,
};
