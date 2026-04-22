import { useState, useEffect } from 'react';

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:4000") + '/api/organizations';

export default function useOrganizations() {
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    async function fetchOrgs() {
      try {
        const res = await fetch(API_URL, { signal: controller.signal });
        clearTimeout(timeoutId);
        
        if (!res.ok) throw new Error('Failed to fetch organizations');
        const data = await res.json();
        if (!cancelled) {
          setOrganizations(data);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Fetch error:", err);
          setError(err.name === 'AbortError' ? 'Connection timed out. Please check if the server is running.' : err.message);
          setLoading(false);
        }
      }
    }

    fetchOrgs();
    return () => { 
      cancelled = true; 
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, []);

  return { organizations, loading, error };
}
