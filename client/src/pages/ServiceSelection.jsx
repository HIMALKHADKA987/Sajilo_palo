import React, { useState, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import useOrganizations from "../hooks/useOrganizations";
import departmentsData from "../data/departments";
import Breadcrumbs from "../components/Breadcrumbs";
import "../styles/ServiceSelection.css";

// Icons
const Icons = {
  Home: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="rgba(255,255,255,0.2)"></path>
      <polyline points="9 22 9 12 15 12 15 22"></polyline>
    </svg>
  ),
  Search: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>
  ),
  Hospital: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6L18 18"></path>
      <path d="M6 6L6 18"></path>
      <path d="M6 12L18 12"></path>
      <rect x="2" y="2" width="20" height="20" rx="2"></rect>
    </svg>
  ),
  Bank: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 21h18"></path>
      <path d="M3 10h18"></path>
      <path d="M5 6l7-3 7 3"></path>
      <path d="M4 10v11"></path>
      <path d="M20 10v11"></path>
      <path d="M8 14v3"></path>
      <path d="M12 14v3"></path>
      <path d="M16 14v3"></path>
    </svg>
  ),
  Gov: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 21h18"></path>
      <path d="M3 7v1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1H3z"></path>
      <path d="M5 21V7"></path>
      <path d="M19 21V7"></path>
      <path d="M9 21V11"></path>
      <path d="M15 21V11"></path>
    </svg>
  ),
  ArrowRight: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12"></line>
      <polyline points="12 5 19 12 12 19"></polyline>
    </svg>
  ),
  ChevronRight: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"></polyline>
    </svg>
  )
};

export default function ServiceSelection() {
  const navigate = useNavigate();
  const { organizations, loading, error } = useOrganizations();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("query") || "");
  const [category, setCategory] = useState(params.get("category") || "All");

  const categories = [
    { id: "All", label: "All Organizations", icon: null },
    { id: "Hospital", label: "Hospitals", icon: <Icons.Hospital /> },
    { id: "Bank", label: "Banks", icon: <Icons.Bank /> },
    { id: "Govt Office", label: "Government", icon: <Icons.Gov /> },
  ];

  const filtered = useMemo(() => {
    if (!organizations) return [];
    return organizations.filter(org => {
      const matchCat = category === "All" || org.type === category;

      // Basic search on org name/branch
      const queryLower = query.toLowerCase();
      let matchQuery = !query ||
        org.name.toLowerCase().includes(queryLower) ||
        org.branch.toLowerCase().includes(queryLower);

      // Enhanced search: also check if any department in this org type matches the query
      if (!matchQuery && query) {
        const orgDeps = departmentsData[org.type] || [];
        const hasMatchingDep = orgDeps.some(d => d.name.toLowerCase().includes(queryLower));
        if (hasMatchingDep) matchQuery = true;
      }

      return matchCat && matchQuery;
    });
  }, [organizations, category, query, departmentsData]);

  const handleOrgClick = (id) => {
    navigate(`/select-department?orgId=${id}`);
  };

  if (loading) return <div className="loading-state">Loading organizations...</div>;
  if (error) return <div className="error-state">Error: {error}</div>;


  return (
    <div className="selection-shell">
      <Breadcrumbs currentStep="Organization" />

      <div className="stepper-container">
        <div className="stepper">
          <div className="step active">
            <div className="step-circle">1</div>
            <div className="step-label">Organization</div>
          </div>
          <div className="step-line"></div>
          <div className="step">
            <div className="step-circle">2</div>
            <div className="step-label">Department</div>
          </div>
          <div className="step-line"></div>
          <div className="step">
            <div className="step-circle">3</div>
            <div className="step-label">Service</div>
          </div>
        </div>
      </div>

      <header className="selection-page-header">
        <h2>Select Organization</h2>
        <p>Choose the organization where you need service</p>

        <div className="search-bar-premium">
          <Icons.Search />
          <input
            type="text"
            placeholder="Search by name or location..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="category-filters">
          {categories.map(cat => (
            <button
              key={cat.id}
              className={`filter-chip ${category === cat.id ? 'active' : ''}`}
              onClick={() => setCategory(cat.id)}
            >
              {cat.icon && <span className="cat-icon">{cat.icon}</span>}
              {cat.label}
            </button>
          ))}
        </div>
      </header>

      {/* Organization Grid */}
      <section className="org-grid">
        {filtered.map(org => (
          <div key={org.id} className="org-card-premium" data-type={org.type} onClick={() => handleOrgClick(org.id)}>
            <div className="org-card-image">
              <img 
                src={org.image ? (org.image.startsWith('http') ? org.image : `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/${org.image.replace(/^\//, '')}`) : '/orgs/service.png'} 
                alt={org.name} 
              />
              <div className="org-type-tag">
                {org.type === "Hospital" ? <Icons.Hospital /> : org.type === "Bank" ? <Icons.Bank /> : <Icons.Gov />}
              </div>
            </div>
            <div className="org-card-top">
            </div>

            <div className="org-card-content">
              <h3>{org.name}</h3>
              <p className="org-location">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                {org.branch}, {org.district}
              </p>
              <p className="org-meta">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                {org.type === "Hospital" ? "24/7 Emergency" : "10:00 AM - 5:00 PM"}
              </p>

              <div className="org-stats">
                <div className="stat">
                  <span className="stat-value">{org.activeTokens ?? (org.stats.capacity / 2)}</span>
                  <span className="stat-label">In Queue</span>
                </div>
                <div className="stat">
                  <span className="stat-value">{org.wait.time.split(' ')[0]}</span>
                  <span className="stat-label">Avg Wait</span>
                </div>
                <div className="org-arrow">
                  <Icons.ArrowRight />
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div >
  );
}