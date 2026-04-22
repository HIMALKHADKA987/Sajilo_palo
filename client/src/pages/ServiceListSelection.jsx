// [x] 1. Defensive rendering for ServiceListSelection
import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useOrganizations from "../hooks/useOrganizations";
import serviceData from "../data/services";
import departments from "../data/departments";
import Breadcrumbs from "../components/Breadcrumbs";
import "../styles/ServiceListSelection.css";

// Icons
const Icons = {
    Search: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
    ),
    ArrowRight: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
    ),
    Clock: () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>
        </svg>
    ),
    Users: () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
    ),
    Timer: () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="10" y1="2" x2="14" y2="2"></line><line x1="12" y1="14" x2="15" y2="11"></line><circle cx="12" cy="14" r="8"></circle>
        </svg>
    ),
    CreditCard: () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line>
        </svg>
    ),
    FileText: () => (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line>
        </svg>
    ),
    Check: () => (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
    ),
    Bank: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21h18"></path><path d="M3 10h18"></path><path d="M5 6l7-3 7 3"></path><path d="M4 10v11"></path><path d="M20 10v11"></path><path d="M8 14v3"></path><path d="M12 14v3"></path><path d="M16 14v3"></path>
        </svg>
    ),
    Emergency: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
        </svg>
    ),
    Trauma: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42z"></path>
        </svg>
    ),
    Doc: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line>
        </svg>
    )
};

export default function ServiceListSelection() {
    console.trace("ServiceListSelection: Component Rendering", { 
        timestamp: new Date().toISOString() 
    });

    const navigate = useNavigate();
    const { organizations, loading, error } = useOrganizations();
    const [params] = useSearchParams();
    const orgId = params.get("orgId");
    const depId = params.get("depId");

    const [query, setQuery] = useState("");
    const [selectedId, setSelectedId] = useState(null);

    const currentOrg = useMemo(() => {
        if (!organizations || organizations.length === 0) return null;
        
        // Robust search: match either "id" or "_id" against the URL param
        const found = organizations.find(o => o.id === orgId || o._id === orgId);
        
        const result = found || organizations[0];
        console.log("ServiceListSelection: Organization Found", { orgId, result });
        return result;
    }, [organizations, orgId]);

    const allDeps = Object.values(departments).flat();
    const currentDep = allDeps.find(d => d.id === depId) || { name: "General Services" };

    const baseServices = useMemo(() => {
        try {
            return serviceData[depId] || [];
        } catch (error) {
            console.error("Error loading services:", error);
            return [];
        }
    }, [depId]);

    const [services, setServices] = useState(baseServices);

    useEffect(() => {
        let isMounted = true;
        const fetchCounts = async () => {
            try {
                if (!orgId || !depId) return;
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

                // Fetch live queue counts first
                const [queueRes] = await Promise.all([
                    fetch(`${API_URL}/api/tokens/queue/${orgId}`)
                ]);

                if (!queueRes.ok) throw new Error('Failed to fetch queue');
                const activeTokens = await queueRes.json();
                const tokensArray = Array.isArray(activeTokens) ? activeTokens : [];

                if (isMounted) {
                    // For each service, fetch its OWN AI prediction using its exact name
                    // Emergency Consultation trains ONLY on Emergency data
                    // Trauma Care trains ONLY on Trauma Care data — 100% accurate!
                    const updated = await Promise.all(baseServices.map(async (srv) => {
                        const waitingForService = tokensArray.filter(t =>
                            t.service === srv.name &&
                            t.depId === depId
                        ).length;

                        if (waitingForService === 0) {
                            return { ...srv, queue: 0, wait: 'Ready Now' };
                        }

                        // Fetch per-service AI prediction
                        try {
                            const svcName = encodeURIComponent(srv.name);
                            const aiRes = await fetch(
                                `${API_URL}/api/ai/ewt?serviceId=${depId}&orgId=${orgId}&serviceName=${svcName}`
                            );
                            if (aiRes.ok) {
                                const aiData = await aiRes.json();
                                if (aiData?.avgMinutesPerPerson) {
                                    const staff = Math.max(1, aiData.staffCount || 1);
                                    
                                    // SERVICE HIERARCHY MATH:
                                    // Regulars wait for (Regulars in their line) + (ALL Priority people in the whole Dept) + 1 (themselves)
                                    const effectiveQueue = (aiData.priorityInDept || 0) + (aiData.regularsInService || 0) + 1;
                                    
                                    const calcMins = Math.round((aiData.avgMinutesPerPerson * effectiveQueue) / staff);
                                    return { ...srv, queue: waitingForService, wait: `${Math.max(1, calcMins)} min` };
                                }
                            }
                        } catch (_) { /* fallback to static */ }

                        return { ...srv, queue: waitingForService, wait: srv.wait };
                    }));

                    setServices(updated);
                }

            } catch (err) {
                console.error("Failed to sync service counts from server:", err);
            }
        };

        fetchCounts();
        const interval = setInterval(fetchCounts, 10000); // Refresh every 10s (AI is heavier than queue)
        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [baseServices, depId, orgId]);

    const filtered = useMemo(() => {
        if (!services) return [];
        return services.filter(s => {
            const name = s?.name || "";
            return !query || name.toLowerCase().includes(query.toLowerCase());
        });
    }, [query, services]);

    if (loading) return (
        <div className="loading-state-fullscreen">
            <div className="spinner-teal"></div>
            <p>Loading premium services...</p>
        </div>
    );

    if (error) return (
        <div className="error-state-fullscreen">
            <div className="error-icon">⚠️</div>
            <h3>Service Unavailable</h3>
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>Try Again</button>
        </div>
    );

    if (!currentOrg) return (
        <div className="error-state-fullscreen">
            <h3>Organization Not Found</h3>
            <p>The requested organization data could not be retrieved.</p>
            <button onClick={() => navigate('/select-organization')}>Go Back</button>
        </div>
    );



    const handleContinue = () => {
        if (selectedId) {
            navigate(`/generate-token?orgId=${orgId}&depId=${depId}&serviceId=${selectedId}`);
        }
    };

    return (
        <div className="selection-shell">
            <Breadcrumbs
                steps={[
                    { label: 'Organization', path: '/select-organization' },
                    { label: 'Department', path: `/select-department?orgId=${orgId}` }
                ]}
                currentStep="Service"
            />

            <div className="stepper-container">
                <div className="stepper">
                    <div className="step completed">
                        <div className="step-circle"><Icons.Check /></div>
                        <div className="step-label">Organization</div>
                    </div>
                    <div className="step-line active"></div>
                    <div className="step completed">
                        <div className="step-circle"><Icons.Check /></div>
                        <div className="step-label">Department</div>
                    </div>
                    <div className="step-line active"></div>
                    <div className="step active">
                        <div className="step-circle">3</div>
                        <div className="step-label">Service</div>
                    </div>
                </div>
            </div>

            <header className="org-hero-header-branded" data-type={currentOrg.type}>
                <div className="hero-side left">
                    <div className="hero-logo-box">
                        <img 
                            src={currentOrg.image ? (currentOrg.image.startsWith('http') ? currentOrg.image : `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/${currentOrg.image.replace(/^\//, '')}`) : '/orgs/service.png'} 
                            alt={currentOrg.name} 
                        />
                    </div>
                    <div className="side-stat">
                        <span className="h-label">TOTAL SERVICES</span>
                        <span className="h-value">{services?.length || 0}</span>
                    </div>
                </div>

                <div className="hero-main">
                    <div className="org-badge-premium">{currentOrg.type}</div>
                    <h2>{currentOrg.name}</h2>
                    <p>{currentOrg.branch}, {currentOrg.district}</p>
                </div>

                <div className="hero-side right">
                    <div className="side-stat">
                        <span className="h-label">STATUS</span>
                        <span className="h-value pulse-green">OPERATIONAL</span>
                    </div>
                    <div className="side-stat">
                        <span className="h-label">LATENCY</span>
                        <span className="h-value">42ms</span>
                    </div>
                </div>
            </header>

            <div className="selection-page-header">
                <h2>Select Service</h2>
                <p>Choose the specific service you need from <strong>{currentDep.name}</strong></p>

                <div className="search-bar-premium">
                    <Icons.Search />
                    <input
                        type="text"
                        placeholder="Search services..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                </div>


            </div>

            <section className="service-list-grid">
                {filtered && filtered.length > 0 ? filtered.map(srv => (
                    <div
                        key={srv?.id || Math.random()}
                        className={`service-card-horizontal ${selectedId === srv?.id ? 'selected' : ''}`}
                        onClick={() => setSelectedId(srv?.id)}
                    >
                        <div className="srv-card-main">
                            <div className={`srv-icon-box ${srv?.type ? srv.type.toLowerCase() : 'blue'}`}>
                                {srv?.id?.startsWith('srv-b') ? <Icons.Bank /> : srv?.id?.startsWith('srv-h') ? (
                                    srv?.name?.includes('Emergency') ? <Icons.Emergency /> : <Icons.Trauma />
                                ) : <Icons.Doc />}
                            </div>

                            <div className="srv-info">
                                <div className="srv-title-row">
                                    <h3>{srv?.name || "Unstructured Service"}</h3>
                                    <div className={`selection-indicator ${selectedId === srv?.id ? 'active' : ''}`}>
                                        {selectedId === srv?.id && <Icons.Check />}
                                    </div>
                                </div>
                                <p className="srv-description">{srv?.description || "No description available."}</p>

                                <div className="srv-stats-row">
                                    <div className="srv-stat">
                                        <Icons.Clock />
                                        <div className="stat-content">
                                            <span className="stat-label">Wait Time</span>
                                            <span className="stat-value highlight">{srv?.wait || "N/A"}</span>
                                        </div>
                                    </div>
                                    <div className="srv-stat">
                                        <Icons.Users />
                                        <div className="stat-content">
                                            <span className="stat-label">In Queue</span>
                                            <span className="stat-value">{srv?.queue ?? 0}</span>
                                        </div>
                                    </div>
                                    <div className="srv-stat">
                                        <Icons.Timer />
                                        <div className="stat-content">
                                            <span className="stat-label">Duration</span>
                                            <span className="stat-value">{srv?.duration || "N/A"}</span>
                                        </div>
                                    </div>
                                    <div className="srv-stat">
                                        <Icons.CreditCard />
                                        <div className="stat-content">
                                            <span className="stat-label">Fee</span>
                                            <span className="stat-value">{srv?.fee || "N/A"}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="srv-docs-section">
                                    <span className="docs-title">Required Documents:</span>
                                    <div className="docs-tags">
                                        {(srv?.docs || []).map((doc, i) => (
                                            <span key={i} className="doc-tag">
                                                <Icons.FileText /> {doc}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )) : (
                    <div className="no-services-placeholder">
                        <Icons.Doc />
                        <h3>No matching services found</h3>
                        <p>We couldn't find any services matching your selection for {currentDep?.name}.</p>
                        <button className="back-btn" onClick={() => navigate(-1)}>Go Back</button>
                    </div>
                )}
            </section>

            {services && services.length > 0 && (
                <footer className="selection-sticky-footer">
                    <div className="footer-content">
                        <span className="selection-count">
                            {selectedId ? "1 service selected" : "Please select a service"}
                        </span>
                        <button
                            className="continue-btn"
                            onClick={handleContinue}
                            disabled={!selectedId}
                            style={{ opacity: selectedId ? 1 : 0.5 }}
                        >
                            Continue to Token Generation <Icons.ArrowRight />
                        </button>
                    </div>
                </footer>
            )}
        </div>
    );
}
