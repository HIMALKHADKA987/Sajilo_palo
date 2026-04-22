import React, { useMemo } from "react";
import useOrganizations from "../hooks/useOrganizations";
import departmentData from "../data/departments";
import Breadcrumbs from "../components/Breadcrumbs";
import { useNavigate, useSearchParams } from "react-router-dom";
import "../styles/DepartmentSelection.css";

// Icons
const Icons = {
    Home: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
        </svg>
    ),
    Emergency: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
        </svg>
    ),
    Steth: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.8 2.3c.6 1.1-.1 2.4-1.3 2.6-1.1.2-2.1-.6-2.5-1.6"></path>
            <path d="M10 2c0 4.4-3.6 8-8 8"></path>
            <path d="M16 8v3c0 4.4-3.6 8-8 8"></path>
            <path d="M22 6c0 8.8-7.2 16-16 16"></path>
            <rect x="14" y="2" width="8" height="4" rx="2"></rect>
        </svg>
    ),
    Lab: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 2v7.5"></path>
            <path d="M14 2v7.5"></path>
            <path d="M8.5 2h7"></path>
            <path d="M14 9.5a5 5 0 1 1-4 0"></path>
            <path d="M5.5 16.5h13"></path>
        </svg>
    ),
    Bank: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21h18"></path><path d="M3 10h18"></path><path d="M5 6l7-3 7 3"></path><path d="M4 10v11"></path><path d="M20 10v11"></path><path d="M8 14v3"></path><path d="M12 14v3"></path><path d="M16 14v3"></path>
        </svg>
    ),
    Doc: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line>
        </svg>
    ),
    Back: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
    ),
    ChevronRight: () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
    ),
    Check: () => (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
    ),
    ArrowRight: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
    )
};

export default function DepartmentSelection() {
    const navigate = useNavigate();
    const { organizations, loading, error } = useOrganizations();
    const [params] = useSearchParams();
    const orgId = params.get("orgId");

    const currentOrg = useMemo(() => {
        if (!organizations) return null;
        return organizations.find(o => o.id === orgId) || organizations[0];
    }, [organizations, orgId]);

    const baseDepartments = useMemo(() => {
        if (!currentOrg) return [];
        return departmentData[currentOrg.type] || departmentData["Hospital"];
    }, [currentOrg]);

    // Reactive state for departments
    const [departments, setDepartments] = React.useState([]);

    React.useEffect(() => {
        if (!baseDepartments.length || !orgId) return;

        const syncCounts = async () => {
            try {
                const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
                const res = await fetch(`${API_HOST}/api/tokens/queue/${orgId}`);
                if (!res.ok) throw new Error("Failed to fetch queue");
                
                const globalTokens = await res.json();

                const updatedPromises = baseDepartments.map(async (dept) => {
                    const realCount = globalTokens.filter(t =>
                        t.depId === dept.id &&
                        (t.status === "Waiting" || t.status === "Next")
                    ).length;

                    const activeCounters = new Set(
                        globalTokens
                            .filter(t => t.depId === dept.id && t.status === "Next" && t.counter)
                            .map(t => t.counter)
                    ).size;

                    // --- AI POWERED PREDICTION (Python) ---
                    let displayWait = dept.wait || "5-10 min";
                    try {
                        const aiRes = await fetch(`${API_HOST}/api/ai/ewt?serviceId=${dept.id}&orgId=${orgId}`);
                        if (aiRes.ok) {
                            const aiData = await aiRes.json();
                            if (aiData.isReady || (aiData.avgMinutesPerPerson === 0 && realCount === 0)) {
                                displayWait = "Ready Now";
                            } else {
                                const staff = Math.max(1, activeCounters);
                                const q = realCount + 1; // Anticipate user joining
                                
                                // CALCULATE TRUE RANGE FROM ALL SERVICES
                                const minWait = Math.round((aiData.minSpeed || aiData.avgMinutesPerPerson) * q / staff);
                                const maxWait = Math.round((aiData.maxSpeed || aiData.avgMinutesPerPerson) * q / staff);
                                
                                if (maxWait <= 3) {
                                    displayWait = "Ready (AI)";
                                } else if (minWait === maxWait) {
                                    // Single service department - provide a small buffer for variance
                                    displayWait = `${Math.max(1, minWait - 1)} - ${maxWait + 2} min (AI)`;
                                } else {
                                    // Multi-service department - show the TRUE SPREAD
                                    displayWait = `${Math.max(1, minWait)} - ${maxWait} min (AI)`;
                                }
                            }
                        }
                    } catch (aiErr) {
                         console.warn("AI Fallback for", dept.name);
                    }

                    return {
                        ...dept,
                        queue: realCount,
                        counters: Math.max(activeCounters, realCount > 0 ? 1 : 0),
                        wait: displayWait
                    };
                });

                const updated = await Promise.all(updatedPromises);
                setDepartments(updated);
            } catch (err) {
                console.error("Sync error:", err);
            }
        };

        syncCounts();
        const interval = setInterval(syncCounts, 5000);
        return () => clearInterval(interval);
    }, [baseDepartments, orgId]);


    if (loading) return <div className="loading-state">Loading departments...</div>;
    if (error) return <div className="error-state">Error: {error}</div>;
    if (!currentOrg) return <div className="error-state">Organization not found</div>;

    const handleDepClick = (id) => {
        navigate(`/select-service?orgId=${orgId}&depId=${id}`);
    };

    return (
        <div className="selection-shell">
            <Breadcrumbs
                steps={[{ label: 'Organization', path: '/select-organization' }]}
                currentStep="Department"
            />

            <div className="stepper-container">
                <div className="stepper">
                    <div className="step completed">
                        <div className="step-circle"><Icons.Check /></div>
                        <div className="step-label">Organization</div>
                    </div>
                    <div className="step-line active"></div>
                    <div className="step active">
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

            <header className="org-hero-header-branded" data-type={currentOrg.type}>
                <div className="hero-side left">
                    <div className="hero-logo-box">
                        <img 
                            src={currentOrg.image ? (currentOrg.image.startsWith('http') ? currentOrg.image : `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/${currentOrg.image.replace(/^\//, '')}`) : '/orgs/service.png'} 
                            alt={currentOrg.name} 
                        />
                    </div>
                    <div className="side-stat">
                        <span className="h-label">TOTAL DEPT</span>
                        <span className="h-value">{departments.length || baseDepartments.length}</span>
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
                <h2>Select Department</h2>
                <p>Choose the department you need to visit</p>
            </div>

            {/* Department Grid */}
            <section className="dept-grid">
                {departments.map(dept => (
                    <div key={dept.id} className="dept-card-premium" onClick={() => handleDepClick(dept.id)}>
                        <div className="dept-card-top">
                            <div className={`dept-icon ${dept.type.toLowerCase()}`}>
                                {currentOrg.type === "Bank" ? <Icons.Bank /> : currentOrg.type === "Hospital" ? (
                                    dept.name === "Emergency" ? <Icons.Emergency /> :
                                        dept.name === "Laboratory" ? <Icons.Lab /> : <Icons.Steth />
                                ) : <Icons.Doc />}
                            </div>
                            <span className={`status-tag ${dept.status.toLowerCase()}`}>{dept.status}</span>
                        </div>

                        <div className="dept-card-content">
                            <h3>{dept.name}</h3>
                            <p className="dept-desc">{dept.description}</p>

                            <div className="dept-stats-grid">
                                <div className="stat-row">
                                    <span className="stat-name">Current Queue</span>
                                    <span className="stat-value">{dept.queue} people</span>
                                </div>
                                <div className="stat-row">
                                    <span className="stat-name">Est. Wait Time</span>
                                    <span className="stat-value highlight">{dept.wait}</span>
                                </div>
                                <div className="stat-row">
                                    <span className="stat-name">Active Counters</span>
                                    <span className="stat-value">{dept.counters}</span>
                                </div>
                            </div>

                            <div className="dept-card-footer">
                                <span className="service-count">{dept.id.includes('b') ? "Bank" : "Medical"} Services</span>
                                <div className="dept-arrow">
                                    <Icons.ArrowRight />
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </section>
        </div>
    );
}
