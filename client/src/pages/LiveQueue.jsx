import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import useSocket from "../hooks/useSocket";
import { getServiceById } from "../services/serviceApi";
import useOrganizations from "../hooks/useOrganizations";
import Breadcrumbs from "../components/Breadcrumbs";
import "../styles/LiveQueue.css";

const Icons = {
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  ),
  Home: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline>
    </svg>
  ),
  Hospital: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="10" width="20" height="12" rx="2"></rect><path d="M12 2v8"></path><path d="M8 2h8"></path><path d="M4 6h16"></path>
    </svg>
  ),
  Layers: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>
    </svg>
  ),
  MapPin: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle>
    </svg>
  ),
  Clock: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>
    </svg>
  ),
  QrCode: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect><path d="M7 7h.01"></path><path d="M17 7h.01"></path><path d="M7 17h.01"></path><path d="M17 17h.01"></path>
    </svg>
  ),
  Share: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
    </svg>
  ),
  Bell: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
    </svg>
  ),
  ChevronRight: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"></polyline>
    </svg>
  ),
  XCircle: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>
    </svg>
  ),
  Info: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>
    </svg>
  ),
  AlertUp: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>
    </svg>
  ),
  TrendingUp: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline>
    </svg>
  )
};

export default function LiveQueue() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { organizations, loading, error } = useOrganizations();
  const [service, setService] = useState(null);
  const [metrics, setMetrics] = useState({
    position: null,
    peopleAhead: null,
    currentServing: "Waiting...",
    estimatedTime: 15,
    initialWaitTime: 15,
    status: 'Waiting'
  });
  const [alert, setAlert] = useState(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [tokenNumber, setTokenNumber] = useState("");

  // Dynamic Progress Calculation
  const progressPercent = metrics.initialWaitTime > 0
    ? Math.max(0, Math.min(100, ((metrics.initialWaitTime - metrics.estimatedTime) / metrics.initialWaitTime) * 100))
    : 0;

  const socket = useSocket();

  const getOrdinal = (n) => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };

  useEffect(() => {
    if (loading || !organizations) return;

    const fetchActiveToken = async () => {
        // 1. Try saved ID first (Works for Guest/Demo)
        const savedId = sessionStorage.getItem("activeTokenId") || localStorage.getItem("activeTokenId");
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';

        if (savedId) {
            try {
                const res = await fetch(`${API_HOST}/api/tokens/${savedId}`);
                if (res.ok) {
                    const data = await res.json();
                    setTokenNumber(data.tokenId);
                    setService({
                        name: data.service,
                        organization: data.orgName || "Organization",
                        department: data.depName || "Department",
                        counter: data.counter ? `Counter ${data.counter}` : "TBD",
                        priority: data.priority,
                        orgId: data.orgId,
                        depId: data.depId
                    });
                    setMetrics(prev => ({
                        ...prev,
                        issuedTime: new Date(data.issuedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    }));
                    return data;
                }
            } catch (err) { console.warn("Saved ID fetch failed, trying User...", err); }
        }

        // 2. Fallback to User lookup
        const user = JSON.parse(sessionStorage.getItem("currentUser") || "{}");
        const uid = user?._id || user?.id;
        if (!uid) return null;

        try {
            const res = await fetch(`${API_HOST}/api/tokens/active/${uid}`);
            if (res.ok) {
                const data = await res.json();
                setTokenNumber(data.tokenId);
                setService({
                    name: data.service,
                    organization: data.orgName || "Organization",
                    department: data.depName || "Department",
                    counter: data.counter ? `Counter ${data.counter}` : "TBD"
                });
                return data;
            }
        } catch (err) { console.error("Active token fetch failed:", err); }
        return null;
    };

    const syncQueueData = async (id) => {
      if (!id) return;
      try {
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const res = await fetch(`${API_HOST}/api/tokens/position/${id}`);
        if (res.ok) {
            const data = await res.json();
            setMetrics(prev => ({
              ...prev,
              position: data.position,
              peopleAhead: data.peopleAhead,
              currentServing: data.peopleAhead === 0 ? "YOU" : "Processing...",
              estimatedTime: (data.peopleAhead + 1) * 5,
              status: data.status,
              issuedTime: data.issuedAt ? new Date(data.issuedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : prev.issuedTime
            }));

            // Proximity alert: 2 people ahead (3rd in line)
            if (data.peopleAhead === 2 && data.status === "Waiting") {
                setAlert({ 
                    message: "📢 Get Ready! You are 3rd in line. Please proceed towards the service area.",
                    type: "proximity"
                });
            } else if (data.status === "Next") {
                setAlert({
                    message: `⚡ IT'S YOUR TURN! Please go to Counter ${data.counter || '?'}.`,
                    type: "call"
                });
            }
            
            // Critical metadata recovery: if names are missing from original fetch, recover them here
            if (data.orgName || data.depName || data.service) {
              setService(prev => ({
                ...prev,
                name: data.service || prev.name,
                organization: data.orgName || prev.organization,
                department: data.depName || prev.department,
                counter: data.counter ? `Counter ${data.counter}` : prev.counter,
                priority: data.priority || prev.priority
              }));
            }
        }
      } catch (err) {
        console.error("Failed to fetch accurate position", err);
      }
    };

    const initialLoad = async () => {
        const token = await fetchActiveToken();
        const user = JSON.parse(sessionStorage.getItem("currentUser") || "{}");
        const uid = user?._id || user?.id;

        if (token?._id) {
            syncQueueData(token._id);
            if (socket) {
                socket.emit('track_token', token._id);
                if (token.depId) socket.emit('join_department', token.depId);
                socket.on('queue_updated', () => syncQueueData(token._id));
                socket.on('token_updated', (updated) => {
                    setTokenNumber(updated.tokenId);
                    syncQueueData(updated._id);
                });
            }
        }
    };

    initialLoad();

    return () => {
      if (socket) {
        socket.off('queue_updated');
      }
    };
  }, [loading, organizations, socket, tokenNumber]);

  if (loading) return <div className="loading-state">Syncing with queue server...</div>;
  if (error) return <div className="error-state">Error: {error}</div>;

  return (
    <div className="tracking-bg">
      <div style={{ padding: '1rem 2rem 0' }}>
        <Breadcrumbs currentStep="Live Queue Status" />
      </div>

      {alert && (
        <div className={`live-queue-alert-banner ${alert.type}`}>
          <div className="alert-banner-content">
            <span className="alert-icon">{alert.type === 'call' ? '🔔' : '📢'}</span>
            <p>{alert.message}</p>
          </div>
          <button className="alert-banner-close" onClick={() => setAlert(null)}>×</button>
        </div>
      )}

      <div className="tracking-grid">
        {/* Left Column: Sidebar Cards */}
        <aside className="sidebar">
          {/* Main Token Card */}
          <div className="token-card-status" data-type={organizations && service ? organizations.find(o => o.name === service.organization)?.type : ""}>
            {organizations && service && (() => {
              const org = organizations.find(o => o.name === service.organization);
              return org?.image ? (
                <div className="token-card-hero">
                  <img src={org.image} alt={org.name} className="token-org-img" />
                  <div className="token-card-hero-overlay"></div>
                </div>
              ) : null;
            })()}
            <div className="card-tags">
              <span className="tag-active"><div className="dot"></div> Active Token</span>
              <span className="tag-active">Regular</span>
            </div>
            <div className="token-main-val">
              <h1>{tokenNumber || "---"}</h1>
              <p>{service?.name || "Service Name"}</p>
              <div className={`priority-indicator-chip ${service?.priority?.toLowerCase() || 'regular'}`}>
                {service?.priority || 'Regular'} Priority
              </div>
            </div>
            <div className="card-details-list">
              <div className="detail-item">
                <Icons.Hospital /> {service?.organization}
              </div>
              <div className="detail-item">
                <Icons.Layers /> {service?.department}
              </div>
              <div className="detail-item">
                <Icons.MapPin /> {service?.counter || "Counter TBD"}
              </div>
              <div className="detail-item">
                <Icons.Clock /> Issued at {metrics.issuedTime}
              </div>
            </div>
          </div>

          {/* Queue Position */}
          <div className="pos-card">
            <h3>Queue Position</h3>
            <div className="pos-circle">
              <div className="pos-num">{metrics.position || metrics.peopleAhead + 1 || 1}</div>
              <div className="pos-ordinal">{metrics.position ? (metrics.position === 1 ? 'NEXT' : getOrdinal(metrics.position)) : '---'}</div>
            </div>
            <p className="pos-text">{metrics.peopleAhead === 0 ? "You are next in line" : `${metrics.peopleAhead} people ahead of you`}</p>
            <div className="wait-footer">
              <div className="wait-label-row">
                <span>Estimated Wait Time</span>
                <span style={{ fontWeight: 800, color: '#0d9488' }}>{metrics.estimatedTime} min</span>
              </div>
              <div className="progress-bar-container">
                <div className="progress-fill" style={{ width: `${progressPercent}%`, transition: 'width 1s ease-in-out' }}></div>
              </div>
              <div className="ai-time-tag">
                <Icons.Clock /> AI-predicted time
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="actions-card">
            <div className="cancel-btn-row-full">
              <button className="btn-cancel-token-prominent">
                <Icons.XCircle /> Cancel Token
              </button>
            </div>
          </div>
        </aside>

        {/* Right Column: Main Tracking Content */}
        <main className="main-content">
          {/* Service Progress Timeline */}
          <div className="progress-card">
            <div className="card-head">
              <h3>Service Progress</h3>
              <span className="time-val">12:38 AM</span>
            </div>
            <div className="timeline">
              <div className="timeline-item completed">
                <div className="tl-icon completed"><Icons.Check /></div>
                <div className="tl-content">
                  <div className="tl-info">
                    <h4>Token Issued</h4>
                    <p>Completed successfully</p>
                  </div>
                  <span className="tl-status-label">12:38 AM</span>
                </div>
              </div>
              <div className="timeline-item completed">
                <div className="tl-icon completed"><Icons.Check /></div>
                <div className="tl-content">
                  <div className="tl-info">
                    <h4>Document Verification</h4>
                    <p>Completed successfully</p>
                  </div>
                  <span className="tl-status-label">Verified</span>
                </div>
              </div>
              <div className="timeline-item active-box">
                <div className="tl-icon active"><Icons.Clock /></div>
                <div className="tl-info-card">
                  <div className="tl-content">
                    <div className="tl-info">
                      <h4>Waiting in Queue</h4>
                      <p>Currently in progress...</p>
                      <p style={{ color: '#0d9488', marginTop: '0.25rem' }}>
                        {metrics.peopleAhead === 0 
                          ? "✨ You are the very next person!" 
                          : `👥 ${metrics.peopleAhead} people ahead`}
                      </p>
                    </div>
                    <span className="tl-status-label now">Now</span>
                  </div>
                </div>
              </div>
              <div className="timeline-item">
                <div className="tl-icon"><Icons.Clock /></div>
                <div className="tl-content">
                  <div className="tl-info">
                    <h4>Service Counter</h4>
                    <p>Waiting to start</p>
                  </div>
                  <span className="tl-status-label">Upcoming</span>
                </div>
              </div>
              <div className="timeline-item">
                <div className="tl-icon"><Icons.Clock /></div>
                <div className="tl-content">
                  <div className="tl-info">
                    <h4>Service Complete</h4>
                    <p>Waiting to start</p>
                  </div>
                  <span className="tl-status-label">Pending</span>
                </div>
              </div>
            </div>
          </div>

          {/* Live Updates Feed */}
          <div className="updates-card">
            <div className="card-head">
              <h3>Live Updates</h3>
              <span className="time-val" style={{ color: '#10b981', fontWeight: 600 }}>● Real-time</span>
            </div>
            <div className="updates-list">
              <div className="update-box green">
                <div className="upd-icon"><Icons.Check /></div>
                <div className="upd-info">
                  <h5>Token Generated Successfully</h5>
                  <p>Your token {tokenNumber || "A-893"} is now active.</p>
                  <span className="upd-time">Just now</span>
                </div>
              </div>
              <div className="update-box blue">
                <div className="upd-icon"><Icons.TrendingUp /></div>
                <div className="upd-info">
                  <h5>Queue Position Updated</h5>
                  <p>You're currently {getOrdinal(metrics.position || 1)} in line.</p>
                  <span className="upd-time">Just now</span>
                </div>
              </div>
              <div className="update-box orange">
                <div className="upd-icon"><Icons.Clock /></div>
                <div className="upd-info">
                  <h5>Estimated Wait Time</h5>
                  <p>AI predicts approximately 29 minutes wait.</p>
                  <span className="upd-time">1 minute ago</span>
                </div>
              </div>
              <div className="update-box purple">
                <div className="upd-icon"><Icons.AlertUp /></div>
                <div className="upd-info">
                  <h5>Assigned Counter</h5>
                  <p>Please proceed to {service?.counter || "Counter 5"} when called.</p>
                  <span className="upd-time">2 minutes ago</span>
                </div>
              </div>
            </div>
          </div>

          {/* Important Reminders */}
          <div className="reminders-block">
            <div className="rem-icon"><Icons.Info /></div>
            <div className="rem-list">
              <div className="rem-item">
                <Icons.Check /> Please arrive at the counter within 2 minutes when your token is called
              </div>
              <div className="rem-item">
                <Icons.Check /> Keep your documents ready for verification
              </div>
              <div className="rem-item">
                <Icons.Check /> If you miss your turn, you may need to get a new token
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}