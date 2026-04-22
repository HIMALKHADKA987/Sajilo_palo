import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useOrganizations from "../hooks/useOrganizations";
import useSocket from "../hooks/useSocket";
import Logo from "../components/Logo";
import "./PublicDisplay.css";

const Icons = {
    ArrowLeft: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>,
    Bell: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    Volume2: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>,
    Info: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>,
    Shield: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>,
    Clock: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
};

export default function PublicDisplay() {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const { organizations, loading } = useOrganizations();
    const [currentTime, setCurrentTime] = useState(new Date());
    const [queue, setQueue] = useState([]);
    const [isAudioEnabled, setIsAudioEnabled] = useState(false);
    const [announcement, setAnnouncement] = useState(localStorage.getItem("lobbyAnnouncement") || "Welcome to Sajilo Pālo. Please wait for your turn.");

    const orgId = params.get("orgId");

    const currentOrg = useMemo(() => {
        if (!organizations) return null;
        if (orgId) return organizations.find(o => String(o.id || o._id) === String(orgId));
        return null;
    }, [organizations, orgId]);

    // Update clock every second
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const socket = useSocket();

    const fetchQueueData = async () => {
        if (!orgId) return;
        try {
            const VITE_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${VITE_API_URL}/api/tokens/queue/${orgId}`);
            if (res.ok) {
                const activeTokens = await res.json();
                setQueue(activeTokens);
            }
        } catch (err) {
            console.error("Failed to sync display queue:", err);
        }

        const savedAnnouncement = localStorage.getItem("lobbyAnnouncement");
        if (savedAnnouncement) setAnnouncement(savedAnnouncement);
    };

    const joinOrgRoom = () => {
        if (socket && currentOrg) {
            const oId = String(currentOrg.id || currentOrg._id);
            console.log(`PublicDisplay joining room: org_${oId}`);
            socket.emit('join_org', oId);
        }
    };

    useEffect(() => {
        fetchQueueData();

        // Join the org socket room
        joinOrgRoom();

        // Re-join after socket reconnect (fixes race condition)
        if (socket) {
            socket.on('connect', joinOrgRoom);
            socket.on('queue_updated', fetchQueueData);
        }

        // Polling fallback every 10s in case socket events miss
        const pollInterval = setInterval(fetchQueueData, 10000);

        return () => {
            clearInterval(pollInterval);
            if (socket) {
                socket.off('connect', joinOrgRoom);
                socket.off('queue_updated', fetchQueueData);
            }
        };
    }, [orgId, socket, currentOrg]);

    const nowServing = queue.filter(t => t.status === "Next").slice(0, 4);
    const nextUp = queue.filter(t => t.status === "Waiting").slice(0, 6);

    const timeFormatter = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
    const dateFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    // Use a ref so audio functions always see the latest value — fixes stale closure bug
    const isAudioEnabledRef = useRef(isAudioEnabled);
    useEffect(() => { isAudioEnabledRef.current = isAudioEnabled; }, [isAudioEnabled]);

    // Pre-load voices on mount (Chrome loads them async)
    const voicesRef = useRef([]);
    useEffect(() => {
        const loadVoices = () => {
            const v = window.speechSynthesis?.getVoices() || [];
            if (v.length > 0) voicesRef.current = v;
        };
        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;
    }, []);

    const playChime = (force = false) => {
        if (!isAudioEnabledRef.current && !force) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            const audioCtx = new AudioContext();
            if (audioCtx.state === 'suspended') audioCtx.resume();

            const playTone = (freq, start, duration, vol) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, start);
                gain.gain.setValueAtTime(0, start);
                gain.gain.linearRampToValueAtTime(vol, start + 0.05);
                gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(start);
                osc.stop(start + duration);
            };
            const now = audioCtx.currentTime;
            playTone(659.25, now, 0.6, 0.15);
            playTone(523.25, now + 0.12, 0.8, 0.12);
        } catch (e) {
            console.error("Web Audio API failed:", e);
        }
    };

    const playAnnouncement = (tokenId, counter) => {
        if (!isAudioEnabledRef.current) return;
        try {
            const synth = window.speechSynthesis;
            if (!synth) return;

            // Cancel any previous utterance (Chrome bug: gets stuck otherwise)
            synth.cancel();

            const spokenToken = tokenId.split('').join(' ');
            const utterance = new SpeechSynthesisUtterance(
                `Token number ${spokenToken}. Please proceed to Counter ${counter || '1'}.`
            );
            utterance.lang = 'en-US';
            utterance.rate = 0.88;
            utterance.pitch = 1;
            utterance.volume = 1;

            // Use pre-loaded voices; prefer Google voice, fallback to first available
            const voices = voicesRef.current;
            const preferred = voices.find(v => v.name.includes('Google') && v.lang.startsWith('en'))
                || voices.find(v => v.lang.startsWith('en'))
                || voices[0];
            if (preferred) utterance.voice = preferred;

            // Delay to let chime play first
            setTimeout(() => synth.speak(utterance), 900);
        } catch (e) {
            console.error("TTS failed:", e);
        }
    };

    // Track the last announced token in a ref (not sessionStorage) to avoid stale data
    const lastAnnouncedToken = useRef(null);

    useEffect(() => {
        if (nowServing.length > 0) {
            const latestToken = nowServing[0].tokenId;
            const latestCounter = nowServing[0].counter;

            if (latestToken !== lastAnnouncedToken.current) {
                lastAnnouncedToken.current = latestToken;
                playChime();
                playAnnouncement(latestToken, latestCounter);
            }
        }
    }, [nowServing]);

    return (
        <div className="public-display-shell">
            <header className="display-header">
                <div className="header-left">
                    <button 
                        className="display-back-btn" 
                        onClick={() => {
                            if (window.history.length > 1) {
                                navigate(-1);
                            } else {
                                navigate("/");
                            }
                        }} 
                        title="Exit Display"
                    >
                        <Icons.ArrowLeft />
                    </button>
                    <div className="brand-logo">
                        <Logo size={36} color="currentColor" strokeWidth={2.5} />
                    </div>
                    <div className="brand-info">
                        <h1>{currentOrg ? currentOrg.name : "Sajilo Pālo"}</h1>
                        <p>{currentOrg ? `${currentOrg.branch} • ${currentOrg.type}` : "Smart Queue Management System"}</p>
                    </div>
                </div>
                <div className="header-right">
                    <div className="audio-control-box">
                        {!isAudioEnabled ? (
                            <button className="btn-enable-audio" onClick={() => { setIsAudioEnabled(true); playChime(true); }}>
                                <Icons.Volume2 /> <span>Enable Sound</span>
                            </button>
                        ) : (
                            <div className="audio-active-tag">
                                <div className="audio-wave">
                                    <span></span><span></span><span></span>
                                </div>
                                <span>Audio Live</span>
                            </div>
                        )}
                    </div>
                    <div className="clock-main">{timeFormatter.format(currentTime)}</div>
                    <div className="date-sub">{dateFormatter.format(currentTime)}</div>
                </div>
            </header>

            {/* Announcement Ticker */}
            <div className="announcement-bar">
                <div className="announcement-label">
                    <Icons.Bell />
                    <span>ANNOUNCEMENT</span>
                </div>
                <div className="ticker-container">
                    <div className="ticker-text">{announcement} • Please be ready when your token number is displayed. • Use our mobile app to track your live position. • {announcement}</div>
                </div>
            </div>

            <div className="display-main">
                {/* Now Serving Section */}
                <section className="serving-panel">
                    <div className="panel-head">
                        <Icons.Volume2 />
                        <h2>Now Serving</h2>
                    </div>
                    <div className="serving-grid">
                        {nowServing.length > 0 ? (
                            nowServing.map(token => (
                                <div key={token.id || token._id} className="serving-card">
                                            <div className="card-top">
                                                <span className="token-label">Token ID</span>
                                                <span className="status-badge active">ACTIVE</span>
                                            </div>
                                            <div className="token-number">{token.tokenId}</div>
                                            <div className="card-footer">
                                                <div className="footer-item">
                                                    <label>Counter</label>
                                                    <strong className="met-highlight">Counter {token.counter || 'TBD'}</strong>
                                                </div>
                                                <div className="footer-item">
                                                    <label>Service Area</label>
                                                    <strong>{token.service || 'Consultation'}</strong>
                                                </div>
                                            </div>
                                </div>
                            ))
                        ) : (
                            <div className="serving-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', background: 'rgba(255,255,255,0.02)' }}>
                                <p style={{ color: 'var(--display-text-muted)', fontSize: '1.2rem' }}>Waiting for customers...</p>
                            </div>
                        )}

                        {/* Professional Service Highlight Card */}
                        {nowServing.length < 3 && (
                            <div className="serving-card glass highlight-card">
                                <div className="card-top">
                                    <span className="token-label">Service Notice</span>
                                    <Icons.Info style={{ color: '#0ca39a' }} />
                                </div>
                                <div className="highlight-content">
                                    <h3>Quick Tip</h3>
                                    <p>Please have your confirmation SMS or printed token ready as you approach the counter for faster service.</p>
                                    <div className="highlight-footer">
                                        <span>Stay Healthy • Stay Safe</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* New Professional Notice Section to fill space at bottom */}
                    <div className="lobby-notices">
                        <div className="notice-card glass">
                            <div className="notice-icon info" style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8' }}><Icons.Info /></div>
                            <div className="notice-content">
                                <h3>Information</h3>
                                <p>Welcome to Sajilo Pālo. Please wait comfortably until your ID is called.</p>
                            </div>
                        </div>
                        <div className="notice-card glass">
                            <div className="notice-icon safety"><Icons.Shield /></div>
                            <div className="notice-content">
                                <h3>Safety First</h3>
                                <p>Please maintain a polite distance and wait for your token number to be clearly displayed on this board.</p>
                            </div>
                        </div>
                        <div className="notice-card glass">
                            <div className="notice-icon info"><Icons.Info /></div>
                            <div className="notice-content">
                                <h3>Need Assistance?</h3>
                                <p>Our help desk at **Counter 12** is ready to assist you with any inquiries or special requirements.</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Next Up Section */}
                <aside className="next-panel">
                    <div className="panel-head secondary">
                        <Icons.Clock />
                        <h2>Next Up</h2>
                    </div>
                    <div className="next-list">
                        {nextUp.length > 0 ? nextUp.map((token, idx) => (
                            <div key={token.id} className="next-row">
                                <div className="row-rank">{idx + 1}</div>
                                <div className="row-id">{token.tokenId}</div>
                                <div className="row-details">
                                    <label>{token.service || 'General'}</label>
                                    <span>Please proceed shortly</span>
                                </div>
                            </div>
                        )) : (
                            <p style={{ textAlign: 'center', color: 'var(--display-text-muted)', marginTop: '2rem' }}>No pending tokens</p>
                        )}
                    </div>
                </aside>
            </div>

            {/* Bottom Status Bar */}
            <footer className="display-status-bar">
                <div className="status-item">
                    <span className="status-dot"></span>
                    Live Synchronization Active
                </div>
                <div className="status-item">
                    Help Desk: Extension 101
                </div>
                <div className="status-item" style={{ color: 'var(--display-primary)', fontWeight: '600' }}>
                    Emergency Services: Counter 0
                </div>
            </footer>
        </div>
    );
}
