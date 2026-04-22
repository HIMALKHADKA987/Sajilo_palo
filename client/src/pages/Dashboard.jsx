import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { QRCodeSVG } from 'qrcode.react';
import { getCurrentUser, logout } from "../services/auth";
import useSocket from "../hooks/useSocket";
import RatingModal from "../components/RatingModal";
import ConfirmModal from "../components/ConfirmModal";
import Logo from "../components/Logo";
import LanguageToggle from "../components/LanguageToggle";
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../translations";
import { 
  Bell, 
  X, 
  Check, 
  CheckCircle, 
  LogOut, 
  Users, 
  Clock, 
  ChevronRight, 
  Search, 
  History, 
  TrendingUp, 
  TrendingDown, 
  Maximize2, 
  Minimize2, 
  Info, 
  AlertCircle, 
  Volume2, 
  VolumeX,
  FastForward,
  Hourglass,
  ArrowRight
} from 'lucide-react';
import "./Dashboard.css";

const Icons = {
  Bell: () => <Bell size={22} strokeWidth={2.5} />,
  X: () => <X size={20} strokeWidth={3} />,
  Check: () => <Check size={20} strokeWidth={3} />,
  CheckCircle: () => <CheckCircle size={20} />,
  LogOut: () => <LogOut size={22} strokeWidth={2.5} />,
  Users: () => <Users size={18} />,
  Clock: () => <Clock size={18} />,
  ChevronRight: () => <ChevronRight size={18} />,
  Search: () => <Search size={20} strokeWidth={2.5} />,
  History: () => <History size={20} />,
  TrendingUp: () => <TrendingUp size={20} />,
  TrendingDown: () => <TrendingDown size={20} />,
  Maximize: () => <Maximize2 size={20} />,
  Minimize: () => <Minimize2 size={20} />,
  Info: () => <Info size={14} />,
  AlertCircle: () => <AlertCircle size={24} />,
  Volume2: () => <Volume2 size={18} strokeWidth={2.5} />,
  VolumeX: () => <VolumeX size={18} strokeWidth={2.5} />,
  FastForward: () => <FastForward size={20} />,
  Hourglass: () => <Hourglass size={18} />,
  ArrowRight: () => <ArrowRight size={20} />,
  Phone: () => <Phone size={16} strokeWidth={2.5} />
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const t = translations[lang];
  const [user, setUser] = useState(getCurrentUser());

  // Failsafe Role Guard + Notification Permission Request
  useEffect(() => {
    if (user && user.role !== "User") {
      const target = (user.role === "Admin" || user.role === "SuperAdmin") 
        ? "/admin/dashboard" 
        : "/staff/dashboard";
      navigate(target);
    }
    
    // Request permission for Desktop Notifications
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, [user, navigate]);

  if (!user || user.role !== "User") return null;
  const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';

  // Helper for safe JSON parsing
  const safeParse = (key, fallback) => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : fallback;
    } catch (e) {
      console.error(`Error parsing ${key}:`, e);
      return fallback;
    }
  };

  const [activeToken, setActiveToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isDismissed, setIsDismissed] = useState(sessionStorage.getItem("hideDashboardWidget") === "true");
  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(safeParse("isNotificationsEnabled", true));
  const [isVerified, setIsVerified] = useState(false);
  const [verifiedCounter, setVerifiedCounter] = useState("");
  const [recentVisits, setRecentVisits] = useState([]);
  const [notification, setNotification] = useState(null);

  // Centralized Auto-dismiss logic for all notifications
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 6000); // Consistent 6-second dismissal
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const socket = useSocket();
  const [isFlashing, setIsFlashing] = useState(false);
  const lastAlertedAhead = React.useRef(null);
  const [positionData, setPositionData] = useState({ peopleAhead: 0, status: 'Waiting' });
  const [showCancelConfirm, setShowCancelConfirm] = useState(false); // NEW: Premium Confirm Modal State
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [completedTokenData, setCompletedTokenData] = useState(null);
  const [isCancelModalOpen, setCancelModalOpen] = useState(false);

  const toggleNotifications = () => {
    const newState = !isNotificationsEnabled;
    setIsNotificationsEnabled(newState);
    localStorage.setItem("isNotificationsEnabled", JSON.stringify(newState));
  };

  const fetchPosition = async (tokenId) => {
    if (!tokenId) return;
    try {
      const res = await fetch(`${API_HOST}/api/tokens/position/${tokenId}`);
      if (res.ok) {
        const data = await res.json();
        setPositionData(data);
      }
    } catch (err) { console.error("Position fetch failed:", err); }
  };

  // --- Proactive 'Be Ready' Alerting Logic (2 People Ahead) ---
  useEffect(() => {
    if (!isNotificationsEnabled) return;
    if (positionData.peopleAhead === 2 && lastAlertedAhead.current !== 2) {
      lastAlertedAhead.current = 2;
      
      // Play soft chime
      playTurnChime(true);
      
      // Trigger Native Device Notification
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("⏱️ GET READY!", {
          body: `Only 2 people are ahead of you for ${activeToken?.service}. Please head towards the counter.`,
          icon: "/favicon.ico"
        });
      }
      
      setNotification({ message: "Almost your turn! (2 people ahead)", type: "info" });
    }
    // Reset alert tracker if queue position changes significantly
    if (positionData.peopleAhead > 2 || positionData.status === 'Next') {
      lastAlertedAhead.current = null;
    }
  }, [positionData.peopleAhead, activeToken?.service, isNotificationsEnabled]);

  const fetchRecentVisits = async (userId) => {
    try {
      const res = await fetch(`${API_HOST}/api/tokens/user/${userId}/recent`);
      if (res.ok) {
        const data = await res.json();
        const normalized = data.map(t => ({
          id: t._id,
          tokenId: t.tokenId,
          orgId: t.orgId,
          orgName: t.orgName,
          depId: t.depId,
          depName: t.depName,
          serviceId: t.serviceId || t.depId,
          serviceName: t.service,
          category: t.orgType,
          timestamp: t.issuedAt
        }));
        setRecentVisits(normalized);
      }
    } catch (err) { console.error("History fetch failed:", err); }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const fetchActiveToken = async () => {
    const savedId = sessionStorage.getItem("activeTokenId") || localStorage.getItem("activeTokenId");
    const uid = user?._id || user?.id;
    
    try {
      let data = null;
      
      // Step 1: Try fetching by specific saved ID first
      if (savedId) {
        const res = await fetch(`${API_HOST}/api/tokens/${savedId}`);
        if (res.ok) data = await res.json();
      }

      // Step 2: Fallback to user's general active token search
      if ((!data || (data.status !== 'Waiting' && data.status !== 'Next' && data.status !== 'Missed')) && uid) {
        const res = await fetch(`${API_HOST}/api/tokens/active/${uid}`);
        if (res.ok) data = await res.json();
      }

      // Step 3: Final Validation & State Update
      if (data && (data.status === 'Waiting' || data.status === 'Next' || data.status === 'Missed')) {
        setActiveToken(data);
        if (data._id) {
           sessionStorage.setItem("activeTokenId", data._id);
           localStorage.setItem("activeTokenId", data._id);
        }
        fetchPosition(data.tokenId);
      } else if (data && data.status === 'Complete') {
        // If the token was completed just before polling or the socket was missed
        setCompletedTokenData(data);
        setShowRatingModal(true);
        setActiveToken(null);
        sessionStorage.removeItem("activeTokenId");
        localStorage.removeItem("activeTokenId");
        setIsVerified(false);
      } else {
        // AGGRESSIVE CLEANUP: No active token found, clear all states and storages
        setActiveToken(null);
        sessionStorage.removeItem("activeTokenId");
        localStorage.removeItem("activeTokenId");
      }
    } catch (err) { 
      console.warn("Active token sync failed:", err);
    }
  };

  useEffect(() => {
    const uid = user?._id || user?.id;
    const init = async () => {
      setIsLoading(true);
      await fetchActiveToken();
      if (uid) await fetchRecentVisits(uid);
      setIsLoading(false);
    };
    init();

    const interval = setInterval(() => {
      fetchActiveToken();
      if (uid) fetchRecentVisits(uid);
    }, 10000); 

    // CROSS-TAB SYNC: Listen for storage changes from other tabs
    const handleStorageChange = (e) => {
      if (e.key === "activeTokenId" && !e.newValue) {
        // If another tab cleared the token, clear it here too
        setActiveToken(null);
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [user?._id]);

  // Auto-cancellation timers have been removed in favor of Staff-controlled validation
  // turn Arrival Chime & Notification Implementation
  const playTurnChime = (force = false) => {
    if (!isNotificationsEnabled && !force) return;

    try {
      // 1. Play Browser Audio
      const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3");
      audio.volume = 0.5;
      audio.play();

      // 2. Play Desktop Notification (if enabled and supported)
      if (force === false && "Notification" in window && Notification.permission === "granted") {
        new Notification("🚀 IT'S YOUR TURN!", {
          body: `Please proceed to Counter ${activeToken?.counter || 'TBD'} for ${activeToken?.service}`,
          icon: "/favicon.ico",
          tag: "token-turn-alert"
        });
      }
    } catch (e) { 
      console.warn("Notification/Audio play failed:", e); 
    }
  };

  useEffect(() => {
    if (socket && activeToken?._id) {
      // Use the internal _id for the room to match the server-side emit logic
      socket.emit('track_token', activeToken._id);
      
      socket.on('token_updated', (updated) => {
        // Handle service completion separately to show rating
        if (updated.status === "Complete" && activeToken) {
           setCompletedTokenData(activeToken);
           setShowRatingModal(true);
           setActiveToken(null);
           sessionStorage.removeItem("activeTokenId");
           localStorage.removeItem("activeTokenId");
           setIsVerified(false);
           return;
        }

        // If the token is missed, update the state so the re-entry recovery form displays
        if (updated.status === "Missed") {
           setActiveToken(updated);
           return;
        }

        if (!isDismissed) {
          // Polling prevention removed
          
          if (updated.status === "Next" && activeToken?.status !== "Next") {
            playTurnChime();
          }

          setActiveToken(updated);
          if (updated.status === "Next") {
            setIsFlashing(true);
            setIsVerified(updated.isVerified);
            setVerifiedCounter(updated.counter || "TBD");
            setNotification({ message: "IT'S YOUR TURN!", type: "success" });
            setTimeout(() => setIsFlashing(false), 3000);
          }
        }
      });
      socket.on('queue_updated', () => {
        if (!isDismissed && activeToken?.tokenId) fetchPosition(activeToken.tokenId);
      });
      return () => {
        socket.off('token_updated');
        socket.off('queue_updated');
      };
    }
  }, [socket, activeToken]);

  const handleReentry = async () => {
    if (!activeToken?.tokenId) return;
    try {
      const res = await fetch(`${API_HOST}/api/tokens/${activeToken._id || activeToken.tokenId}/reentry`, {
        method: 'POST',
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) {
        const data = await res.json();
        setActiveToken(data.token);
        setNotification({ message: "Recovery successful. Priority position reinstated.", type: "success" });
      } else {
        const err = await res.json();
        setNotification({ message: err.error || "Reentry failed", type: "error" });
      }
    } catch (err) {
      console.error("Reentry error:", err);
    }
  };

  const handleDismissWidget = (e) => {
    if (e) e.stopPropagation();
    setIsDismissed(true);
    sessionStorage.setItem("hideDashboardWidget", "true");
  };

  const handleCancelClick = (e) => {
    if (e) e.stopPropagation();
    setCancelModalOpen(true);
  };

  const handleCancelToken = async () => {
    const targetId = activeToken?._id || activeToken?.tokenId;
    if (!targetId) return;
    
    // Optimistic UI
    setActiveToken(null);
    setIsDismissed(true);
    setCancelModalOpen(false);
    sessionStorage.removeItem("activeTokenId");
    localStorage.removeItem("activeTokenId");

    try {
      const res = await fetch(`${API_HOST}/api/tokens/${targetId}`, {
        method: 'DELETE',
        headers: { "Authorization": `Bearer ${sessionStorage.getItem("authToken")}` }
      });
      if (!res.ok) {
        // Only if it really failed and it wasn't a 404/403 (e.g. network error)
        console.warn("Cancel request failed on server, but already cleared locally.");
      } else {
        setNotification({ message: "Token cancelled successfully", type: "success" });
        // Redirect to start a new booking
        setTimeout(() => navigate('/select-organization'), 1500);
      }
    } catch (err) { 
      console.error("Cancel failed:", err);
      setNotification({ message: "Network error, token removed from view", type: "info" });
    }
  };

  const [tickerIndex, setTickerIndex] = useState(0);
  const pulseEvents = [
    t.pulse_1,
    t.pulse_2,
    t.pulse_3,
    t.pulse_4
  ];

  useEffect(() => {
    const timer = setInterval(() => setTickerIndex(prev => (prev + 1) % pulseEvents.length), 4500);
    return () => clearInterval(timer);
  }, []);

  if (isLoading) return (
    <div className="dashboard-shell loading">
      <div className="skeleton-hero" style={{ height: '300px', margin: '4rem', opacity: 0.5 }}></div>
      <div className="skeleton-grid" style={{ padding: '0 4rem', gap: '2rem' }}>
        <div className="skeleton-card" style={{ height: '180px' }}></div>
        <div className="skeleton-card" style={{ height: '180px' }}></div>
        <div className="skeleton-card" style={{ height: '180px' }}></div>
      </div>
    </div>
  );

  return (
    <div className={`dashboard-shell ${isFlashing ? 'flashing-next' : ''}`}>
      {/* Only show the verified splash if they are actually being called (Next) */}
      {isVerified && activeToken?.status === 'Next' && (
        <div className="verified-overlay">
          <div className="success-check-wrapper"><Icons.Check /></div>
          <h1>{t.verified}</h1>
          <p>{t.proceed_to} <strong>{t.counter.toUpperCase()} {verifiedCounter}</strong></p>
          <button className="btn-dismiss-success" onClick={() => setIsVerified(false)}>{t.continue}</button>
        </div>
      )}

      {notification && (
        <div className={`toast-notification ${notification.type}`}>
          <div className="toast-content">
            {notification.type === 'success' ? <Icons.Check /> : <Icons.AlertCircle />}
            <span>{notification.message}</span>
          </div>
          <button className="toast-close" onClick={() => setNotification(null)}>✕</button>
        </div>
      )}

      <nav className="dash-nav">
        <div className="nav-brand">
          <div className="dash-logo-box" style={{ background: 'transparent' }}>
            <Logo size={40} color="var(--primary)" strokeWidth={3} />
          </div>
          <div className="brand-text">
            <h2>Sajilo Pālo</h2>
            <span>{t.customer_concierge}</span>
          </div>
        </div>
        <div className="dash-nav-actions">
            <LanguageToggle />
            <button className={`notif-toggle ${isNotificationsEnabled ? 'on' : 'off'}`} onClick={toggleNotifications}>
              <Icons.Bell />
            </button>
          
          <div className="user-capsule" onClick={() => navigate('/profile')}>
            <div className="avatar-sm">
              {user.avatarUrl ? (
                <img src={`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}${user.avatarUrl}`} alt="Me" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
              ) : (
                user.name[0]
              )}
            </div>
            <div className="user-meta">
              <span className="u-name">{user.name}</span>
              <span className="u-role">{t.premium_member}</span>
            </div>
          </div>
          
          <button className="logout-trigger-refined" onClick={handleLogout} title="Sign Out">
            <Icons.LogOut />
          </button>
        </div>
      </nav>

      <main className="dash-content">
        <div className="discovery-section">
          <header className="discovery-header">
            <div className="discovery-main-info">
              <h1>Welcome, <span className="highlight-name">{user.name.split(' ')[0]}</span></h1>
              <div className="system-pulse-ticker hud-card">
              <div className="hud-scanline"></div>
              <span className="hud-tag">VER: 1.0.4 - SYS_ACT</span>
              <div className="pulse-icon-box">
                <div className="pulse-dot-active"></div>
              </div>
              <div className="ticker-content" key={tickerIndex}>
                <span className="ticker-label">PULSE:</span>
                <p>{pulseEvents[tickerIndex]}</p>
              </div>
            </div>
            </div>
          </header>

          <div className="discovery-grid">
            <div className="discovery-card bank electric-card" onClick={() => navigate('/select-organization?category=Bank')}>
              <div className="d-card-icon">🏦</div>
              <h3>Banking</h3>
              <span className="d-card-link">Explore <Icons.ChevronRight /></span>
            </div>
            <div className="discovery-card health electric-card" onClick={() => navigate('/select-organization?category=Hospital')}>
              <div className="d-card-icon">🏥</div>
              <h3>Healthcare</h3>
              <span className="d-card-link">View <Icons.ChevronRight /></span>
            </div>
            <div className="discovery-card govt electric-card" onClick={() => navigate('/select-organization?category=Govt Office')}>
              <div className="d-card-icon">🏛️</div>
              <h3>Government</h3>
              <span className="d-card-link">See Offices <Icons.ChevronRight /></span>
            </div>
          </div>

          <div className="discovery-insights-grid">
            <div className="glass-card insight-card hud-card">
              <div className="hud-scanline"></div>
              <span className="hud-tag">REG_LOG_08</span>
              <div className="insight-header"><Icons.History /> <h3>Service Registry</h3></div>
              <div className="recent-list">
                {recentVisits.length > 0 ? recentVisits.slice(0, 3).map(visit => (
                  <div key={visit.id} className="recent-item">
                    <div className="recent-meta">
                      <strong>{visit.orgName}</strong>
                      <span>{visit.serviceName}</span>
                    </div>
                  </div>
                )) : (
                  <div className="empty-registry-state">
                    <div className="empty-icon-circle">📜</div>
                    <p style={{ fontWeight: 600, color: 'white' }}>No history yet</p>
                    <p style={{ fontSize: '0.8rem', opacity: 0.7 }}>Your journey is just beginning. Your visit history will appear here.</p>
                  </div>
                )}
              </div>
            </div>
            <div className="glass-card insight-card highlight-insight hud-card">
              <div className="hud-scanline"></div>
              <span className="hud-tag">INT_SYS_7</span>
              <div className="insight-header"><Icons.TrendingDown /> <h3>Queue Intelligence</h3></div>
              <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.7)', lineHeight: '1.6' }}>
                Peak performance detected at primary centers. Optimal visit time currently suggested between 1:00 PM - 3:00 PM.
              </p>
            </div>
          </div>
        </div>

        {activeToken && !isDismissed && activeToken.status !== 'Missed' && (
          <div className={`token-floating-widget electric-card ${isMinimized ? 'minimized' : ''} ${activeToken.status === 'Next' ? 'is-calling' : ''}`} onClick={() => isMinimized && setIsMinimized(false)}>
            {activeToken.status === 'Next' && !isMinimized && (
              <div className="calling-banner urgent"><Icons.Hourglass /> PROCEED TO COUNTER</div>
            )}
            <div className="widget-header">
               <span>LIVE TOKEN</span>
               <div className="widget-controls">
                <button onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }}>{isMinimized ? '□' : '−'}</button>
                <button onClick={handleDismissWidget}>×</button>
               </div>
            </div>
            {!isMinimized && (
              <div className="widget-content">
                <div className="widget-token-main">
                   <h2>{activeToken.tokenId}</h2>
                   <p>{activeToken.service}</p>
                   {activeToken.docsVerified && (
                     <div className="pre-verified-badge" style={{ display:'flex', alignItems: 'center', gap: '6px', justifyContent: 'center', color: '#10b981', fontSize: '0.75rem', fontWeight: 'bold', marginTop: '4px', background: 'rgba(16, 185, 129, 0.1)', padding: '4px 12px', borderRadius: '100px', width: 'fit-content', margin: '8px auto 0' }}>
                       <Icons.Check /> DOCS PRE-VERIFIED
                     </div>
                   )}
                   <div className="qr-ticket-box">
                      <QRCodeSVG value={`SAJILO|${activeToken._id}`} size={120} />
                   </div>
                   {/* Visual Queue Progress */}
                   {activeToken.status === 'Waiting' && (
                     <div className="widget-progress-premium">
                       <div className="progress-labels">
                         <span>Queue Progress</span>
                         <span>{positionData.peopleAhead > 0 ? `${positionData.peopleAhead} ahead` : 'Almost there'}</span>
                       </div>
                       <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${Math.max(10, 100 - (positionData.peopleAhead * 15))}%` }}></div>
                       </div>
                     </div>
                   )}
                </div>
                <div className="widget-actions-bottom">
                  <Link to="/live-queue" className="btn-widget-track">Track Queue</Link>
                  <button onClick={(e) => { e.stopPropagation(); setShowCancelConfirm(true); }} className="btn-widget-cancel">Cancel</button>
                </div>
              </div>
            )}
            {isMinimized && <div className="minimized-pill"><strong>{activeToken.tokenId}</strong></div>}
          </div>
        )}

        {/* Premium Cancellation Modal */}
        {showCancelConfirm && (
          <div className="premium-modal-overlay">
            <div className="premium-modal-content animate-zoom-in">
              <div className="modal-icon-bagde danger"><Icons.AlertCircle /></div>
              <h2>Cancel Token?</h2>
              <p>You are about to withdraw from the queue. This action cannot be undone and your priority will be lost.</p>
              
              <div className="modal-actions-horizontal">
                <button className="btn-modal-secondary" onClick={() => setShowCancelConfirm(false)}>Go Back</button>
                <button className="btn-modal-danger" onClick={() => { setShowCancelConfirm(false); handleCancelToken(); }}>Confirm Cancellation</button>
              </div>
            </div>
          </div>
        )}

        {/* In-App Rating & Feedback Modal */}
        {showRatingModal && completedTokenData && (
          <RatingModal 
            token={completedTokenData} 
            onClose={() => {
              setShowRatingModal(false);
              setCompletedTokenData(null);
            }} 
            onSubmit={() => {
              setNotification({ message: "Thank you for your feedback!", type: "success" });
            }}
          />
        )}

        {activeToken?.status === 'Missed' && (
          <div className="missed-turn-overlay">
            <div className="missed-turn-modal">
              <div className="missed-turn-icon"><Icons.AlertCircle /></div>
              <h2>Service Interruption</h2>
              <p>We were unable to verify your presence for token <strong>{activeToken?.tokenId}</strong>.</p>
              
              <div className="recovery-fee-notice" style={{ background: 'rgba(225, 29, 72, 0.05)', border: '1px solid rgba(225, 29, 72, 0.1)', padding: '1.25rem', borderRadius: '20px', marginBottom: '2rem', textAlign: 'left' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <div style={{ color: '#e11d48', marginTop: '2px' }}><Icons.Info /></div>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569', lineHeight: '1.5' }}>
                    A nominal <strong>Service Recovery Fee</strong> of <strong>Rs. 50</strong> will be applied to reinstate your priority position.
                  </p>
                </div>
              </div>

              <div className="missed-turn-actions-vertical" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <button className="btn-reentry" onClick={handleReentry} style={{ background: '#0ca39a', color: 'white', padding: '1rem', borderRadius: '16px', fontWeight: 'bold' }}>
                  Reinstate Priority position
                </button>
                <button className="btn-new-token" onClick={handleCancelClick} style={{ background: 'transparent', color: '#94a3b8', border: 'none' }}>
                  Issue New Token Instead
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* SVG Electric Filter Definition - Perfected for 60FPS+ Smooth Flow */}
      <svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true" focusable="false">
        <filter id="electric-distort">
          <feTurbulence type="turbulence" baseFrequency="0.01 0.03" numOctaves="1" seed="2" result="turbulence">
            <animate 
              attributeName="baseFrequency" 
              values="0.01 0.03; 0.015 0.05; 0.01 0.03" 
              dur="4s" 
              repeatCount="indefinite" 
            />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="turbulence" scale="8" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </svg>

      <ConfirmModal
        isOpen={isCancelModalOpen}
        title="Cancel Token"
        message="Are you sure you want to cancel your current token? You will lose your position in the queue and this action cannot be undone."
        onConfirm={handleCancelToken}
        onCancel={() => setCancelModalOpen(false)}
        type="danger"
      />
    </div>
  );
};

export default Dashboard;
