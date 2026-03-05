import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import { getEffectiveSubdomain } from "../utils/subdomain";

export function TenantBranding({ children }) {
  const [tenant, setTenant] = useState(null);

  useEffect(() => {
    if (!getEffectiveSubdomain()) return;
    apiRequest("/api/tenant")
      .then(setTenant)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!tenant) return;
    if (tenant.primaryColor) {
      document.documentElement.style.setProperty("--primary", tenant.primaryColor);
    }
  }, [tenant]);

  return children;
}

export function useTenant() {
  const [tenant, setTenant] = useState(null);
  useEffect(() => {
    if (!getEffectiveSubdomain()) return;
    apiRequest("/api/tenant")
      .then(setTenant)
      .catch(() => {});
  }, []);
  return tenant;
}
