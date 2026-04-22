// This file now fetches organizations from the API instead of hardcoding them.
// It provides both a default export (cached array) and a fetchOrganizations() function.
// Components should use the useOrganizations hook for reactive data.

let _cache = [];
let _fetched = false;

export async function fetchOrganizations() {
  if (_fetched && _cache.length > 0) return _cache;
  try {
    const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
    const res = await fetch(`${API_URL}/api/organizations`);
    if (!res.ok) throw new Error('API error');
    _cache = await res.json();
    _fetched = true;
  } catch (err) {
    console.warn('Failed to fetch organizations from API, using empty array:', err.message);
    _cache = [];
  }
  return _cache;
}

// Pre-fetch on load for non-hook consumers
fetchOrganizations();

// Default export is the cache array (will be empty initially, filled after fetch)
export default _cache;

// Helper to get cached orgs synchronously (after initial fetch completes)
export function getCachedOrganizations() {
  return _cache;
}