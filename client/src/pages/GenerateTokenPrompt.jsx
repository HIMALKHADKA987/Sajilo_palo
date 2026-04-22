import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getCurrentUser } from "../services/auth";
import useSocket from "../hooks/useSocket";
import useOrganizations from "../hooks/useOrganizations";
import departmentData from "../data/departments";
import serviceData from "../data/services";
import Breadcrumbs from "../components/Breadcrumbs";
import DocumentUpload from "../components/DocumentUpload";
import { uploadDocument } from "../services/serviceApi";
import "../styles/GenerateTokenPrompt.css";

const Icons = {
    Home: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
        </svg>
    ),
    Check: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
    ),
    Info: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
    ),
    User: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>
        </svg>
    ),
    Crown: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7z"></path><path d="M5 20h14"></path>
        </svg>
    ),
    AlertCircle: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
    ),
    Summary: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>
        </svg>
    ),
    Clock: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>
        </svg>
    ),
    Flag: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line>
        </svg>
    ),
    Token: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="5" width="20" height="14" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line><line x1="7" y1="15" x2="7.01" y2="15"></line><line x1="12" y1="15" x2="12.01" y2="15"></line><line x1="17" y1="15" x2="17.01" y2="15"></line>
        </svg>
    ),
    Smartphone: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line>
        </svg>
    ),
    Bell: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
        </svg>
    ),
    Eye: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>
        </svg>
    ),
    ArrowLeft: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
    ),
    ArrowRight: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
    )
};

export default function GenerateTokenPrompt() {
    const navigate = useNavigate();
    const user = getCurrentUser() || {};
    const { organizations, loading, error } = useOrganizations();
    const [params] = useSearchParams();
    const [priority, setPriority] = useState("Regular");
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [generatedToken, setGeneratedToken] = useState(null);
    const [docs, setDocs] = useState([]);
    const [aiData, setAiData] = useState(null); // Full AI metrics
    const [aiWaitTime, setAiWaitTime] = useState(null); // Display string
    const [notification, setNotification] = useState({ show: false, message: "", type: "error" });
    const socket = useSocket();

    // Auto-close modal if token is served or skipped while looking at it
    useEffect(() => {
        if (socket && generatedToken?._id && showSuccess) {
            const tokenId = generatedToken._id;
            socket.emit('track_token', tokenId);

            const handleUpdate = (updated) => {
                // Since we are in the specific room for this token, 
                // any 'token_updated' we receive is for this token.
                if (updated.status === 'Complete' || updated.status === 'Missed') {
                    setShowSuccess(false);
                }
            };

            socket.on('token_updated', handleUpdate);

            return () => {
                socket.off('token_updated', handleUpdate);
            };
        }
    }, [socket, generatedToken?._id, showSuccess]);

    const orgId = params.get("orgId");
    const depId = params.get("depId");
    const serviceId = params.get("serviceId");

    const triggerAlert = (message, type = "error") => {
        setNotification({ show: true, message, type });
        // Auto-hide after 5 seconds
        setTimeout(() => setNotification(prev => ({ ...prev, show: false })), 5000);
    };

    const currentOrg = useMemo(() => {
        if (!organizations) return null;
        return organizations.find(o => o.id === orgId) || organizations[0];
    }, [organizations, orgId]);

    const currentDep = useMemo(() => {
        if (!currentOrg) return null;
        const departments = departmentData[currentOrg.type] || departmentData["Hospital"] || [];
        return departments.find(d => d.id === depId) || departments[0];
    }, [currentOrg, depId]);

    const currentSrv = useMemo(() => {
        if (!currentDep) return null;
        const services = serviceData[currentDep.id] || serviceData["dep-h-001"] || [];
        return services.find(s => s.id === serviceId) || services[0];
    }, [currentDep, serviceId]);

    // ── Fetch real AI wait time for this specific service ────────────────────
    useEffect(() => {
        if (!depId || !orgId || !currentSrv?.name) return;
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const svcName = encodeURIComponent(currentSrv.name);
        fetch(`${API_URL}/api/ai/ewt?serviceId=${depId}&orgId=${orgId}&serviceName=${svcName}`)
            .then(r => r.json())
            .then(data => {
                setAiData(data); // Store raw counts for dynamic math
                if (data?.isReady) {
                    setAiWaitTime('Ready Now');
                } else if (data?.avgMinutesPerPerson) {
                    setAiWaitTime(`~${Math.round(data.avgMinutesPerPerson)} min per person`);
                }
            })
            .catch(() => setAiWaitTime(null));
    }, [depId, orgId, currentSrv?.name]);

    const getDocSuggestions = () => {
        const isHealth = currentSrv?.type?.toLowerCase().includes('health') || currentOrg?.type?.toLowerCase().includes('hospital') || currentOrg?.type?.toLowerCase() === 'hospital';
        const isBank = currentOrg?.type?.toLowerCase().includes('bank') || currentOrg?.type?.toLowerCase() === 'bank';
        
        if (priority === 'Special') return ["Senior Citizen Card", "Disability ID", "Staff/VIP Badge"];
        if (isHealth) return ["Referral Slip", "Citizenship", "Previous Reports"];
        if (isBank) return ["Citizenship (KYC)", "Income Proof", "Recent Photo"];
        return ["Citizenship", "Ward Recommendation", "Any Govt. ID"];
    };

    async function handleUpload(file) {
        try {
            const docMeta = await uploadDocument(file);
            setDocs(d => [...d, docMeta]);
        } catch(e) {
            console.error(e);
            triggerAlert("Failed to upload document. Please try again.");
        } 
    }

    if (loading) return <div className="loading-state">Initializing token prompt...</div>;
    if (error) return <div className="error-state">Error: {error}</div>;
    if (!currentOrg || !currentDep || !currentSrv) return <div className="error-state">Service configuration not found</div>;

    const getWaitTimeRange = () => {
        if (!aiData || aiData.isReady) return aiWaitTime || "Ready Now";

        const speed = aiData.avgMinutesPerPerson || 10;
        const staff = Math.max(1, aiData.staffCount || 1);

        // 👑 3-TIER HIERARCHY MATH
        if (priority === 'Emergency') {
            return 'Immediate (0-2 min)';
        }

        if (priority === 'Express' || priority === 'Special' || priority === 'VIP') {
            // Priority users jump the regular line. 
            // They wait for: (Priority Ahead) + 1 (themselves)
            const wait = Math.round(((aiData.priorityInDept || 0) + 1) * speed / staff);
            return `~${Math.max(1, wait)} min (Priority Line)`;
        }

        // Regular users wait for: (Regulars Ahead) + (All Priority Ahead) + 1 (themselves)
        const totalAhead = (aiData.regularsInService || 0) + (aiData.priorityInDept || 0) + 1;
        const wait = Math.round(totalAhead * speed / staff);
        return `~${Math.max(1, wait)} min (Regular Line)`;
    };

    const isDocRequired = priority === 'Special';
    
    const getDocRequirementLabel = () => {
        if (priority === 'Special') return "Verify Your Documents (Compulsory)";
        if (priority === 'Emergency') return "Verify Your Documents (Strongly Recommended)";
        return "Verify Your Documents (Optional)";
    };

    const handleGenerate = async () => {
        if (!acceptTerms) {
            triggerAlert("Access Denied: Please agree to the terms and conditions before generating a token.", "warning");
            return;
        }

        if (isDocRequired && docs.length === 0) {
            triggerAlert("Verification Required: Special Priority requires a supporting document (e.g., ID Card).", "error");
            return;
        }

        setIsSubmitting(true);

        try {
            const VITE_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            
            const payload = {
                name: user?.name || "Guest User",
                service: currentSrv?.name || "General Service",
                priority: priority,
                orgId: currentOrg?.id,
                depId: currentDep?.id,
                orgName: currentOrg?.name,
                depName: currentDep?.name,
                orgType: currentOrg?.type || "General",
                serviceId: currentSrv?.id,
                userId: user?._id || user?.id || null,
                documents: docs
            };

            const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const response = await fetch(`${API_HOST}/api/tokens`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Server responded with ${response.status}`);
            }

            const queueToken = await response.json();
            setGeneratedToken(queueToken);

            // Reset dismissal flags so the tracker shows for the NEW token
            sessionStorage.removeItem("hideDashboardWidget");
            sessionStorage.removeItem("hideGlobalWidget");

            // Store in sessionStorage for isolated tab tracking using unique DB ID
            sessionStorage.setItem("activeTokenId", queueToken._id);

            // --- Record this as a recent visit (LocalStorage for Guests only) ---
            if (!user) {
                try {
                    const visit = {
                        id: Date.now(),
                        tokenId: queueToken.tokenId,
                        orgId: currentOrg.id,
                        orgName: currentOrg.name,
                        depId: currentDep.id,
                        depName: currentDep.name,
                        serviceId: currentSrv.id,
                        serviceName: currentSrv.name,
                        category: currentOrg.type,
                        location: `${currentOrg.branch}, ${currentOrg.district}`,
                        timestamp: new Date().toISOString()
                    };
                    const existing = JSON.parse(localStorage.getItem("recentVisits") || "[]");
                    const updated = [visit, ...existing.filter(v => v.orgId !== currentOrg.id || v.serviceId !== currentSrv.id)].slice(0, 10);
                    localStorage.setItem("recentVisits", JSON.stringify(updated));
                } catch (e) { console.warn("Could not save recent visit:", e); }
            }

            setShowSuccess(true);
        } catch (error) {
            console.error("Error generating token:", error);
            triggerAlert(`Critical Error: ${error.message}. Please check your connection.`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleTrackStatus = () => {
        navigate("/dashboard");
    };


    return (
        <div className="selection-shell">
            <Breadcrumbs
                steps={[
                    { label: 'Organization', path: '/select-organization' },
                    { label: 'Department', path: `/select-department?orgId=${orgId}` },
                    { label: 'Service', path: `/select-service?orgId=${orgId}&depId=${depId}` }
                ]}
                currentStep="Generate Token"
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
                    <div className="step completed">
                        <div className="step-circle"><Icons.Check /></div>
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
                        <span className="h-label">SERVICE</span>
                        <span className="h-value">{currentSrv.name}</span>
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
                <h2>Generate Token</h2>
                <p>Review your selection and confirm to generate your queue token</p>
            </div>

            {notification.show && (
                <div className={`hud-alert-overlay ${notification.type}`}>
                    <div className="hud-alert-box">
                        <div className="hud-alert-icon"><Icons.AlertCircle /></div>
                        <div className="hud-alert-content">
                            <label>{notification.type.toUpperCase()} SYSTEM MESSAGE</label>
                            <p>{notification.message}</p>
                        </div>
                        <button className="hud-alert-close" onClick={() => setNotification({ ...notification, show: false })}>×</button>
                    </div>
                </div>
            )}

            <div className="prompt-container">
                <section className="summary-section">
                    <div className="section-head">
                        <Icons.Summary /> <h3 className="clarity-header-forced" style={{ color: '#ffffff', textShadow: '0 0 15px rgba(0, 255, 242, 0.6)', fontWeight: '800' }}>Service Summary</h3>
                    </div>
                    <div className="summary-grid">
                        <div className="summary-item">
                            <label>Organization</label>
                            <p>{currentOrg.name}</p>
                        </div>
                        <div className="summary-item">
                            <label>Department</label>
                            <p>{currentDep.name}</p>
                        </div>
                        <div className="summary-item">
                            <label>Service</label>
                            <p>{currentSrv.name}</p>
                        </div>
                        <div className="summary-row">
                            <div className="summary-item">
                                <label>Duration</label>
                                <p>{currentSrv.duration || "15-20 min"}</p>
                            </div>
                            <div className="summary-item">
                                <label>Service Fee</label>
                                <p>{currentSrv.fee || "Free"}</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="priority-section">
                    <div className="section-head">
                        <Icons.Flag /> <h3 className="clarity-header-forced" style={{ color: '#ffffff', textShadow: '0 0 15px rgba(0, 255, 242, 0.6)', fontWeight: '800' }}>Select Priority Level</h3>
                    </div>
                    <div className="priority-grid">
                        <div
                            className={`priority-card ${priority === "Regular" ? "active" : ""}`}
                            onClick={() => setPriority("Regular")}
                        >
                            <div className="p-icon reg"><Icons.User /></div>
                            <div className="p-info">
                                <h4>Regular</h4>
                                <p>Standard queue service</p>
                            </div>
                            <div className="p-footer">
                                <span>Additional Fee:</span>
                                <span className="fee">Free</span>
                            </div>
                            {priority === "Regular" && <div className="p-check"><Icons.Check /></div>}
                        </div>

                        <div
                            className={`priority-card vip ${priority === "Express" ? "active" : ""}`}
                            onClick={() => setPriority("Express")}
                        >
                            <div className="p-icon vip"><Icons.Check /></div>
                            <div className="p-info">
                                <h4>Express / Fast Track</h4>
                                <p>Skip the line</p>
                            </div>
                            <div className="p-footer">
                                <span>Additional Fee:</span>
                                <span className="fee">Rs. 500</span>
                            </div>
                            {priority === "Express" && <div className="p-check"><Icons.Check /></div>}
                        </div>

                        <div
                            className={`priority-card ${priority === "Special" ? "active" : ""}`}
                            onClick={() => setPriority("Special")}
                            style={{ borderColor: priority === "Special" ? "#8b5cf6" : "" }}
                        >
                            <div className="p-icon" style={{ background: "#ede9fe", color: "#8b5cf6" }}><Icons.Crown /></div>
                            <div className="p-info">
                                <h4>Special / VIP</h4>
                                <p>Elderly, Differently-Abled, Staff</p>
                            </div>
                            <div className="p-footer">
                                <span>Additional Fee:</span>
                                <span className="fee alert" style={{ color: "#8b5cf6", background: "none", padding: 0 }}>Docs Required</span>
                            </div>
                            {priority === "Special" && <div className="p-check" style={{ background: "#8b5cf6" }}><Icons.Check /></div>}
                        </div>

                        {currentOrg?.type === "Hospital" && (
                            <div
                                className={`priority-card emg ${priority === "Emergency" ? "active" : ""}`}
                                onClick={() => setPriority("Emergency")}
                            >
                                <div className="p-icon emg"><Icons.AlertCircle /></div>
                                <div className="p-info">
                                    <h4>Emergency</h4>
                                    <p>Immediate medical attention</p>
                                </div>
                                <div className="p-footer">
                                    <span>Additional Fee:</span>
                                    <span className="fee alert">Recommended</span>
                                </div>
                                {priority === "Emergency" && <div className="p-check"><Icons.Check /></div>}
                            </div>
                        )}
                    </div>
                </section>

                <section className="document-upload-section">
                    <div className="section-head">
                        <div className="head-icon-glow"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg></div>
                        <h3 className="clarity-header-forced" style={{ color: '#ffffff', textShadow: '0 0 15px rgba(0, 255, 242, 0.6)', fontWeight: '800' }}>{getDocRequirementLabel()}</h3>
                    </div>
                    <DocumentUpload onSelect={handleUpload} files={docs} suggestions={getDocSuggestions()} />
                </section>

                <section className="ai-prediction-box">
                    <div className="ai-icon"><Icons.Clock /></div>
                    <div className="ai-info">
                        <label>AI-Predicted Wait Time</label>
                        <span className="wait-val">{getWaitTimeRange()}</span>
                    </div>
                    <div className="ai-tag">
                        <span>✨ AI Powered</span>
                        <p>Based on current queue</p>
                    </div>
                </section>

                <label className="terms-agreement">
                    <input
                        type="checkbox"
                        checked={acceptTerms}
                        onChange={(e) => setAcceptTerms(e.target.checked)}
                    />
                    <div className="terms-text">
                        <strong>I accept the terms and conditions</strong>
                        <p>By generating a token, you agree to our service terms, privacy policy, and queue management rules. Please arrive at least 5 minutes before your estimated time.</p>
                    </div>
                </label>

                <div className="prompt-actions">
                    <button className="btn-cancel" onClick={() => navigate(-1)}>Cancel</button>
                    <button
                        className="btn-generate"
                        disabled={isSubmitting}
                        onClick={handleGenerate}
                    >
                        {isSubmitting ? "Processing..." : "Confirm & Generate Token"} <Icons.ArrowRight />
                    </button>
                </div>

                <section className="important-notes-box">
                    <div className="notes-header">
                        <Icons.Info /> Important Notes:
                    </div>
                    <ul>
                        <li>Your token will be valid for today only</li>
                        <li>Please arrive at least 5 minutes before your estimated time</li>
                        <li>Missing your turn may result in token cancellation</li>
                        <li>You can track your token status in real-time from the dashboard</li>
                    </ul>
                </section>
            </div>

            {showSuccess && (
                <div className="modal-overlay">
                    <div className="success-modal">
                        <div className="success-icon-main">
                            <Icons.Check />
                        </div>
                        <h2>Token Generated!</h2>
                        <p className="subtitle">Your token has been successfully generated</p>

                        <div className="token-card-box">
                            <span className="token-label">Your Token Number</span>
                            <div className="token-number">{generatedToken?.tokenId || "---"}</div>
                            <span className="priority-badge">{generatedToken?.priority || priority} Priority</span>
                        </div>

                        <div className="modal-summary">
                            <div className="summary-row-mini">
                                <span className="label">Service</span>
                                <span className="value">{generatedToken?.service || currentSrv.name}</span>
                            </div>
                            <div className="summary-row-mini">
                                <span className="label">Organization</span>
                                <span className="value">{currentOrg.name}</span>
                            </div>
                            <div className="summary-row-mini">
                                <span className="label">Department</span>
                                <span className="value">{currentDep.name}</span>
                            </div>
                            <div className="summary-row-mini">
                                <span className="label">Est. Wait Time</span>
                                <span className="value highlight">
                                    {getWaitTimeRange()}
                                </span>
                            </div>
                        </div>

                        <div className="modal-next-steps">
                            <div className="step-item">
                                <div className="step-icon blue">
                                    <Icons.Smartphone />
                                </div>
                                <p>Track your token status in real-time</p>
                            </div>
                            <div className="step-item">
                                <div className="step-icon purple">
                                    <Icons.Bell />
                                </div>
                                <p>You'll receive notifications when it's your turn</p>
                            </div>
                        </div>

                        <button className="btn-track" onClick={handleTrackStatus}>
                            <Icons.Eye /> Track Token Status
                        </button>
                    </div>
                </div>
            )}
        </div >
    );
}
