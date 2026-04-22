import { getCachedOrganizations } from "../data/organizations";

export async function fetchServices() {
  // Return organizations from the API-backed cache
  return getCachedOrganizations();
}

export function filterServices(services, { type = "All", query = "" } = {}) {
  const q = query.trim().toLowerCase();
  if (!services) return [];
  
  return services.filter((org) => {
    const matchType = type === "All" ? true : org.type === type;
    const matchQuery = !q ? true : (
      org.name.toLowerCase().includes(q) ||
      org.branch.toLowerCase().includes(q)
    );
    return matchType && matchQuery;
  });
}