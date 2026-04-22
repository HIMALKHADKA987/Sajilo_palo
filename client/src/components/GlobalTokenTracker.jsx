import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getCurrentUser } from "../services/auth";
import useSocket from "../hooks/useSocket";
import ConfirmModal from "./ConfirmModal";
import { 
    Bell, 
    X, 
    ChevronUp, 
    ExternalLink, 
    Maximize2, 
    Minimize2 
} from 'lucide-react';
import "./GlobalTokenTracker.css";

const Icons = {
    Bell: () => <Bell size={20} strokeWidth={2.5} />,
    X: () => <X size={18} strokeWidth={3} />,
    ChevronUp: () => <ChevronUp size={20} strokeWidth={2.5} />,
    ExternalLink: () => <ExternalLink size={16} />,
    Maximize: () => <Maximize2 size={20} />,
    Minimize: () => <Minimize2 size={20} />,
};

export default function GlobalTokenTracker() {
    const user = getCurrentUser();
    const socket = useSocket();
    const navigate = useNavigate();
    const location = useLocation();

    const [activeToken, setActiveToken] = useState(null);
    const [positionData, setPositionData] = useState({ peopleAhead: 0, status: 'Waiting' });
    const [isExpanded, setIsExpanded] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [alert, setAlert] = useState(null);
    const [isDismissed, setIsDismissed] = useState(sessionStorage.getItem("hideGlobalWidget") === "true");
    const [isCancelModalOpen, setCancelModalOpen] = useState(false);
    // Track the last proximity alert threshold we fired so we don't spam the same alert
    const lastAlertedAhead = useRef(null);

    // Don't show on login/register/landing, or when on dedicated tracking pages
    const isExcludedPage = [
        '/login', 
        '/register', 
        '/oauth/callback', 
    ].includes(location.pathname) || location.pathname === '/';
    const isUser = user?.role === "User";

    const fetchStatus = useCallback(async (tokenId) => {
        if (!tokenId) return;
        try {
            const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/position/${tokenId}`);
            if (res.ok) {
                const data = await res.json();
                if (data) {
                    setPositionData(data);

                    // Proximity alert: fires when <= 2 people are ahead
                    if (data.status === "Waiting" && data.peopleAhead <= 2 && data.peopleAhead >= 0) {
                        // Only fire if we haven't alerted for this exact count yet
                        if (lastAlertedAhead.current !== data.peopleAhead) {
                            lastAlertedAhead.current = data.peopleAhead;
                            
                            const msg = data.peopleAhead === 0 
                                ? "⚡ You're next! Please be ready at the service counter."
                                : `📢 Almost your turn! Only ${data.peopleAhead} person${data.peopleAhead > 1 ? 's' : ''} ahead. Please make your way to the service area.`;
                            
                            setAlert({ message: msg, type: "proximity" });
                        }
                    } else if (data.peopleAhead > 2) {
                        // Reset alert threshold tracker so it can fire again when they get close
                        lastAlertedAhead.current = null;
                        if (alert?.type === 'proximity') setAlert(null);
                    }
                }
            }
        } catch (err) { console.error("Position fetch failed:", err); }
    }, []);

    const fetchActiveToken = useCallback(async () => {
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        
        // Priority 1: Check sessionStorage for an ID we JUST generated
        const savedId = sessionStorage.getItem("activeTokenId");
        
        try {
            let data = null;
            if (savedId) {
                const res = await fetch(`${API_HOST}/api/tokens/${savedId}`);
                if (res.ok) data = await res.json();
            }

            // Priority 2: If no session ID or session ID was stale, check User's active tokens
            if (!data && user?._id) {
                const res = await fetch(`${API_HOST}/api/tokens/active/${user._id}`);
                if (res.ok) data = await res.json();
            }

            if (data && (data.status === 'Waiting' || data.status === 'Next')) {
                setActiveToken(data);
                if (data._id) fetchStatus(data._id);
            } else {
                // AGGRESSIVE CLEANUP: If the token is finished or not found, clear everything
                setActiveToken(null);
                sessionStorage.removeItem("activeTokenId");
                localStorage.removeItem("activeTokenId");
            }
        } catch (err) { console.error("Active token fetch failed:", err); }
    }, [user?._id, fetchStatus, isDismissed]);

    useEffect(() => {
        if (isUser && !isExcludedPage) {
            fetchActiveToken();
            // Poll every 15s to keep position/proximity data fresh even without socket events
            const interval = setInterval(() => {
                fetchActiveToken();
            }, 15000);
            return () => clearInterval(interval);
        }
    }, [isUser, isExcludedPage, fetchActiveToken]);

    useEffect(() => {
        if (socket && activeToken?._id) {
            socket.emit('track_token', activeToken._id);
            socket.emit('join_department', activeToken.depId);

            socket.on('token_updated', (updated) => {
                if (updated.status === "Complete" || updated.status === "Missed") {
                    setActiveToken(null);
                    setAlert(null);
                    sessionStorage.removeItem("activeTokenId");
                    localStorage.removeItem("activeTokenId");
                    return;
                }

                if (!isDismissed) {
                    setActiveToken(updated);
                    fetchStatus(updated._id);
                }
                
                if (updated.status === "Next") {
                    setAlert({ 
                        message: `📢 IT'S YOUR TURN! Please proceed to Counter ${updated.counter || '1'}.`, 
                        type: "call" 
                    });
                }
            });

            socket.on('token_recalled', (data) => {
                setAlert({ message: `RECALL: Please go to Counter ${data.counter || '?'} immediately!`, type: "call" });
            });

            socket.on('queue_updated', () => {
                if (!isDismissed && activeToken?._id) {
                    fetchStatus(activeToken._id);
                }
            });

            socket.on('token_transferred', (data) => {
                const { newTokenId, newDisplayId, department } = data;
                setAlert({ 
                    message: `🔄 Transferred to ${department}! New Token: ${newDisplayId}. Redirecting...`, 
                    type: "success" 
                });
                
                // Switch tracking to the new token
                sessionStorage.setItem("activeTokenId", newTokenId);
                localStorage.setItem("activeTokenId", newTokenId);
                
                // Give the user a moment to see the notification then refresh
                setTimeout(() => {
                    fetchActiveToken();
                }, 2500);
            });

            return () => {
                socket.off('token_updated');
                socket.off('token_recalled');
                socket.off('queue_updated');
                socket.off('token_transferred');
            };
        }
    }, [socket, activeToken?._id, activeToken?.depId, fetchStatus]);

    const handleCancelClick = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        setCancelModalOpen(true);
    };

    const confirmCancelToken = async () => {
        if (!activeToken?.tokenId) return;

        try {
            const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/${activeToken.tokenId}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                setCancelModalOpen(false);
                setActiveToken(null);
                setAlert(null);
                sessionStorage.removeItem("activeTokenId");
                localStorage.removeItem("activeTokenId");
            }
        } catch (err) { console.error("Cancel failed:", err); }
    };

    useEffect(() => {
        if (alert && alert.type !== 'call') {
            const timer = setTimeout(() => setAlert(null), 12000);
            return () => clearTimeout(timer);
        }
    }, [alert]);

    if (!isUser || isExcludedPage || !activeToken || isDismissed) return null;

    return (
        <div className={`global-tracker-container ${isExpanded ? 'expanded' : (isMinimized ? 'is-minimized' : 'minimized')} ${alert ? 'has-alert' : ''}`}>
            {alert && (
                <div className={`tracker-alert ${alert.type}`}>
                    <div className="alert-content">
                        <Icons.Bell />
                        <p>{alert.message}</p>
                    </div>
                    <button className="alert-close" onClick={() => setAlert(null)}><Icons.X /></button>
                </div>
            )}

            <div className="tracker-main" onClick={() => setIsExpanded(!isExpanded)}>
                <div className="tracker-badge">
                    <div className="token-id-chip">{activeToken.tokenId}</div>
                    {!isExpanded && (
                        <div className="pos-indicator">
                            {positionData.status === "Next" ? "CALLING" : `${positionData.peopleAhead} ahead`}
                        </div>
                    )}
                </div>

                {isExpanded && (
                    <div className="tracker-details">
                        <div className="detail-row">
                            <label>Status</label>
                            <span className={`status-val ${positionData.status === "Next" ? 'calling' : 'waiting'}`}>
                                {positionData.status === "Next" ? "Now Calling" : "Waiting"}
                            </span>
                        </div>
                        {positionData.status === "Next" && positionData.counter && (
                            <div className="detail-row">
                                <label>Counter</label>
                                <span className="counter-val">{positionData.counter}</span>
                            </div>
                        )}
                        <div className="detail-row">
                            <label>Next Step</label>
                            <span className="step-val">{positionData.peopleAhead > 0 ? `Wait for ${positionData.peopleAhead} people` : "Proceed to counter"}</span>
                        </div>
                        <div className="tracker-actions-bottom" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                            <button className="btn-view-full" onClick={(e) => { e.stopPropagation(); navigate('/dashboard'); setIsExpanded(false); }}>
                                View Full Dashboard <Icons.ExternalLink />
                            </button>
                            <button className="btn-global-cancel" style={{ background: 'transparent', border: '1px solid rgba(248,113,113,0.3)', color: '#f87171', padding: '6px', borderRadius: '8px', fontSize: '0.75rem', cursor: 'pointer' }} onClick={handleCancelClick}>
                                Cancel Token
                            </button>
                        </div>
                    </div>
                )}

                <div className="tracker-toggle" onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }}>
                    {isMinimized ? <Icons.Maximize /> : <Icons.Minimize />}
                </div>
            </div>
            
            <button className="tracker-hide-btn" title="Hide for session" onClick={() => { setIsDismissed(true); sessionStorage.setItem("hideGlobalWidget", "true"); }}>
                <Icons.X />
            </button>
            {/* Premium Confirm Modal */}
            <ConfirmModal 
                isOpen={isCancelModalOpen}
                title="Cancel Token"
                message="Are you sure you want to cancel your token? This will permanently remove you from the queue. This action cannot be undone."
                onConfirm={confirmCancelToken}
                onCancel={() => setCancelModalOpen(false)}
                type="danger"
            />
        </div>
    );
}
