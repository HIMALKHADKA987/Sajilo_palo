import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { getCurrentUser, logout } from "../services/auth";
import Logo from "../components/Logo";
import useOrganizations from "../hooks/useOrganizations";
import departments from "../data/departments";
import serviceData from "../data/services";
import useSocket from "../hooks/useSocket";
import LanguageToggle from "../components/LanguageToggle";
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../translations";
import { 
    PieChart, Pie, Cell, 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, 
    Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import ConfirmModal from "../components/ConfirmModal";
import { 
    CheckCircle, 
    Clock, 
    Hourglass, 
    Users, 
    Bell, 
    LogOut, 
    Monitor, 
    Plus, 
    Phone, 
    FastForward, 
    Check, 
    ArrowRight, 
    Maximize2, 
    Camera, 
    AlertCircle, 
    X 
} from 'lucide-react';
import "./StaffDashboard.css";

const Icons = {
    CheckCircle: () => <CheckCircle size={20} />,
    Clock: () => <Clock size={20} />,
    Hourglass: () => <Hourglass size={20} />,
    Users: () => <Users size={20} />,
    Bell: () => <Bell size={20} />,
    LogOut: () => <LogOut size={20} />,
    Monitor: () => <Monitor size={20} />,
    Plus: () => <Plus size={20} />,
    Phone: () => <Phone size={20} />,
    FastForward: () => <FastForward size={20} />,
    Check: () => <Check size={20} strokeWidth={3} />,
    ArrowRight: () => <ArrowRight size={20} />,
    Maximize: () => <Maximize2 size={20} />,
    Camera: () => <Camera size={20} />,
    AlertCircle: () => <AlertCircle size={20} />,
    X: () => <X size={20} />
};


export default function StaffDashboard() {
    const navigate = useNavigate();
    const { lang } = useLanguage();
    const t = translations[lang];
    const { organizations, loading, error } = useOrganizations();
    const user = getCurrentUser();
    const activeTimerRef = useRef(0);

    // Redirect to login if no user session exists
    useEffect(() => {
        if (!loading && !user) navigate("/login");
    }, [user, loading, navigate]);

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

    // --- Identification Helpers ---
    const isStaff = user?.role === "Staff";
    const profileOrgId = user?.orgId || "";
    const profileDepId = user?.depId || "";

    // --- State Hooks (Must be before any returns) ---
    const [selectedDepId, setSelectedDepId] = useState(profileDepId || "");
    const [showDeptModal, setShowDeptModal] = useState(!profileDepId && !isStaff);
    const [queue, setQueue] = useState([]);
    const [actionHistory, setActionHistory] = useState({ history: [], totalServedToday: 0, totalServedAllTime: 0 });
    const [lastSynced, setLastSynced] = useState(null);
    const [activeTimer, setActiveTimer] = useState(0); 
    const [arrivalTimer, setArrivalTimer] = useState(60); 
    const [isGraceExpired, setIsGraceExpired] = useState(false);    const [showScanner, setShowScanner] = useState(false);
    const [scanError, setScanError] = useState(null);    
    const [scanSuccessMsg, setScanSuccessMsg] = useState(null);
    const [activeTokenId, setActiveTokenId] = useState(null);
    const [lobbyAnnouncement, setLobbyAnnouncement] = useState("Welcome to Sajilo Pālo. Please wait for your turn.");
    const [isUpdatingAnnouncement, setIsUpdatingAnnouncement] = useState(false);
    const [notification, setNotification] = useState(null);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
    const [transferData, setTransferData] = useState({ targetDepId: "", targetService: "" });
    const [assignedCounter, setAssignedCounter] = useState(user?.lastAssignedCounter || "1");
    const [isCounterEditing, setIsCounterEditing] = useState(false);
    const [selectedOrgType, setSelectedOrgType] = useState("Hospital");
    const [activeTab, setActiveTab] = useState("queue"); // 'queue' or 'analytics'
    const [analyticsData, setAnalyticsData] = useState({ ratingDist: [], recentReviews: [], stats: {} });
    const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);
    const [isRevokeModalOpen, setRevokeModalOpen] = useState(false);
    const [revokeTargetId, setRevokeTargetId] = useState(null);
    const socket = useSocket();

    // Derived Data
    const servingToken = useMemo(() => queue.find(t => t.status === "Next"), [queue]);

    // Timer Effect (Dual Purpose: Grace Countdown & Service Duration)
    useEffect(() => {
        let interval;
        if (servingToken) {
            if (activeTokenId !== servingToken._id) {
                setActiveTokenId(servingToken._id);
            }

            interval = setInterval(() => {
                const now = new Date();
                const calledAt = new Date(servingToken.calledAt || servingToken.issuedAt);
                const secondsSinceCall = Math.floor((now - calledAt) / 1000);

                if (!servingToken.isVerified) {
                    // 60s Arrival Grace Period
                    const remaining = Math.max(0, 60 - secondsSinceCall);
                    setArrivalTimer(remaining);
                    setIsGraceExpired(remaining === 0);
                    setActiveTimer(0); 
                } else {
                    // Service Duration (starts after verification)
                    const verifiedAt = new Date(servingToken.calledAt); // We reuse calledAt for verification time in the backend for now
                    const duration = Math.max(0, Math.floor((now - verifiedAt) / 1000));
                    setActiveTimer(duration);
                    setArrivalTimer(60);
                    setIsGraceExpired(false);
                }
            }, 1000);
        } else {
            setActiveTokenId(null);
            setActiveTimer(0);
            setArrivalTimer(60);
            setIsGraceExpired(false);
        }
        return () => clearInterval(interval);
    }, [servingToken, activeTokenId]);

    const fetchHistory = async () => {
        const staffId = user?._id || user?.id;
        if (!staffId) return;
        try {
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/history/${staffId}`, {
                headers: { "Authorization": `Bearer ${sessionStorage.getItem("authToken")}` }
            });
            if (res.ok) {
                const data = await res.json();
                // Ensure we handle both the new object structure and potential legacy array responses
                if (data && typeof data === 'object' && !Array.isArray(data)) {
                    setActionHistory(data);
                } else {
                    setActionHistory({ history: Array.isArray(data) ? data : [], totalServedToday: 0, totalServedAllTime: 0 });
                }
                
                // --- ID RECOVERY LOGIC ---
                // If staff member has no depId but history has tokens, use the depId from history
                if (!selectedDepId && data.history && data.history.length > 0) {
                    const recoveredDepId = data.history[0].depId;
                    console.log(`[DEBUG] Recovering depId from history: ${recoveredDepId}`);
                    setSelectedDepId(recoveredDepId);
                }
            }
        } catch (err) { console.error("Failed to fetch history:", err); }
    };

    const fetchAnalytics = async () => {
        if (!dep) return;
        const dId = dep.id || dep._id;
        setIsAnalyticsLoading(true);
        try {
            const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/analytics/${dId}?staffId=${user?._id || user?.id}`, {
                headers: { "Authorization": `Bearer ${sessionStorage.getItem("authToken")}` }
            });
            if (res.ok) {
                const data = await res.json();
                setAnalyticsData(data);
            }
        } catch (err) {
            console.error("Failed to fetch analytics:", err);
        } finally {
            setIsAnalyticsLoading(false);
        }
    };

    const org = useMemo(() => {
        if (!organizations || organizations.length === 0) return null;
        if (!user) return null;
        // Search by orgId from profile
        return organizations.find(o => o.id === profileOrgId || o._id === profileOrgId) || organizations[0];
    }, [organizations, user, profileOrgId]);

    const dep = useMemo(() => {
        if (!org) return { name: "General Services", id: "dep-gen" };
        const allDeps = Object.values(departments).flat();
        return allDeps.find(d => d.id === selectedDepId) ||
            (departments[org.type] ? departments[org.type][0] : { name: "General Services", id: "dep-gen" });
    }, [org, selectedDepId]);

    const [newCustomer, setNewCustomer] = useState({
        name: "",
        service: "",
        priority: "Regular",
        depId: ""
    });

    useEffect(() => {
       if (dep && !newCustomer.depId) {
          setNewCustomer(prev => ({ ...prev, service: serviceData[dep.id]?.[0]?.name || "", depId: dep.id }));
       }
    }, [dep]);

    const activeFetchRef = useRef(0);

    // --- QR SCANNER LOGIC ---
    const playSuccessSound = () => {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // High pitch beep
            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.1);
        } catch (e) { console.warn("Audio feedback failed", e); }
    };

    const onScanSuccess = async (decodedText) => {
        try {
            // Data format: SAJILO|TOKEN_DB_ID|TOKEN_LABEL
            const parts = decodedText.split('|');
            if (parts[0] !== 'SAJILO' || parts.length < 2) {
                setScanError("Invalid QR Code (Not a Sajilo Pālo ticket)");
                return;
            }

            const tokenDbId = parts[1];
            // Support legacy 2-part QR codes and new 3-part codes
            const tokenLabel = parts[2] || "Token";
            
            // 1. Instant Tactical Feedback
            playSuccessSound();
            const modal = document.querySelector('.scanner-modal');
            if (modal) modal.classList.add('success-flash');
            
            // Show matching message immediately in the modal
            setScanError(null);
            setScanSuccessMsg(`✨ QR Matched! Verifying ticket ${tokenLabel}...`);

            // Notify server of arrival/verification
            const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/verify-arrival`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${sessionStorage.getItem("authToken")}`
                },
                body: JSON.stringify({ tokenId: tokenDbId, staffId: user?._id || user?.id })
            });

            if (res.ok) {
                setScanSuccessMsg(`✨ Wonderful! Ticket ${tokenLabel} verified successfully! ✨`);
                setNotification({ message: `✨ Wonderful! Ticket ${tokenLabel} verified successfully! ✨`, type: "success" });
                fetchQueue();
                
                // Close scanner after a delay so they can read the success message
                setTimeout(() => {
                    setShowScanner(false);
                    setScanSuccessMsg(null);
                    setScanError(null);
                }, 1200);
            } else {
                const err = await res.json();
                setScanSuccessMsg(null);
                setScanError(err.error || "Verification failed");
            }
        } catch (err) {
            console.error("Scan processing failed:", err);
            setScanSuccessMsg(null);
            setScanError("Failed to verify ticket. Please try again.");
        }
    };

    const onScanError = (err) => {
        // Silent on scan error to avoid console spam
    };

    useEffect(() => {
        if (showScanner) {
            const scanner = new Html5QrcodeScanner("qr-reader", { 
                fps: 24, // Boost from 10 to 24 for smoother/faster capture
                qrbox: { width: 280, height: 280 }, // Slightly larger box
                aspectRatio: 1.0,
                formatsToSupport: [ Html5QrcodeSupportedFormats.QR_CODE ], // Focus search to speed up engine
                experimentalFeatures: {
                    useBarCodeDetectorIfSupported: true // Use native hardware acceleration if available
                }
            }, false);

            scanner.render(onScanSuccess, onScanError);

            return () => {
                scanner.clear().catch(e => console.error("Scanner clear failed:", e));
            };
        }
    }, [showScanner]);
    // --- END QR LOGIC ---

    const fetchQueue = async () => {
        if (!dep || !org) return;
        const oId = org.id || org._id;
        const dId = dep.id || dep._id;
        if (!oId || !dId) return;
        
        const fetchId = ++activeFetchRef.current;
        
        try {
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/queue/${oId}/${dId}?t=${Date.now()}`);
            if (res.ok) {
                const activeQueue = await res.json();
                if (fetchId === activeFetchRef.current) {
                    setQueue(activeQueue);
                    setLastSynced(new Date().toLocaleTimeString());
                }
            }
        } catch (err) {
            console.error("Failed to sync queue:", err);
        }
    };

    useEffect(() => {
        if (!dep || !org) return;
        const dId = String(dep.id || dep._id || "");
        const oId = String(org.id || org._id || "");
        
        fetchQueue();
        fetchAnalytics(); 
        
        if (socket && oId && dId) {
            console.log(`Staff joining rooms: org_${oId}, dept_${dId}`);
            socket.emit('join_department', dId);
            socket.emit('join_org', oId);

            const handleSync = () => {
                console.log("Queue refresh triggered by signal");
                fetchQueue();
                fetchHistory();
            };

            socket.on('queue_updated', handleSync);
            return () => {
                socket.off('queue_updated', handleSync);
            }
        }
    }, [dep?.id, org?.id, socket, assignedCounter]);

    useEffect(() => {
        if (notification) {
            const timer = setTimeout(() => setNotification(null), 3000);
            return () => clearTimeout(timer);
        }
    }, [notification]);

    useEffect(() => {
        fetchHistory();
    }, [user?._id, user?.id]);

    useEffect(() => {
        if (org) setSelectedOrgType(org.type);
    }, [org]);

    // --- Loading & Error Checks ---
    if (loading) return <div className="loading-state-fullscreen"><p>Initializing staff dashboard...</p></div>;
    if (!user) return <div className="loading-state-fullscreen"><p>Redirecting to login...</p></div>;
    if (error) return <div className="error-state-fullscreen"><p>Error: {error}</p></div>;
    if (!org) return <div className="error-state-fullscreen"><p>Organization profile not found</p></div>;


    // --- Action Handlers ---
    const updateCounter = async (newCounter) => {
        try {
            setAssignedCounter(newCounter);
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            await fetch(`${API_HOST}/api/auth/counter`, {
                method: "PUT",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${sessionStorage.getItem("authToken")}`
                },
                body: JSON.stringify({ counter: newCounter })
            });
            setIsCounterEditing(false);
            setNotification({ message: `Workstation updated to Counter ${newCounter}`, type: "success" });
        } catch (err) { console.error("Failed to update counter", err); }
    };

    const handleCallToken = async (id) => {
        try {
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/${id}/status`, {
                method: "PUT",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${sessionStorage.getItem("authToken")}`
                },
                body: JSON.stringify({ 
                    status: "Next", 
                    counter: assignedCounter,
                    servedBy: user?._id || user?.id 
                })
            });
            if (res.ok) {
                await fetchQueue();
                setNotification({ message: `Calling customer...`, type: "info" });
            } else {
                const errorData = await res.json();
                setNotification({ message: `Error: ${errorData.details || 'Failed to call customer'}`, type: "error" });
            }
        } catch (err) { console.error("Failed to call token", err); }
    };

    const handleCallNext = () => {
        const firstWaiting = queue.find(t => t.status === "Waiting");
        if (firstWaiting) {
            handleCallToken(firstWaiting._id);
        } else {
            setNotification({ message: "No more tokens in queue", type: "info" });
        }
    };

    const handleRecall = async (id) => {
        try {
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/${id}/recall`, {
                method: "POST",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${sessionStorage.getItem("authToken")}`
                },
                body: JSON.stringify({ counter: assignedCounter })
            });
            if (res.ok) {
                await fetchQueue();
                setNotification({ message: `Re-calling customer...`, type: "info" });
            }
        } catch (err) { console.error("Failed to recall token:", err); }
    };

    const handleMarkMissed = async (id) => {
        try {
            const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/${id}/status`, {
                method: "PUT",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${sessionStorage.getItem("authToken")}`
                },
                body: JSON.stringify({ 
                    status: "Missed",
                    servedBy: user?._id || user?.id 
                })
            });
            if (res.ok) {
                await fetchQueue();
                await fetchAnalytics();
                setNotification({ message: "Customer marked as missed.", type: "warning" });
            }
        } catch (err) { console.error("Failed to mark missed", err); }
    };

    const handleServeToken = async (id) => {
        try {
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/${id}/status`, {
                method: "PUT",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${sessionStorage.getItem("authToken")}`
                },
                body: JSON.stringify({ 
                    status: "Complete",
                    servedBy: user?._id || user?.id 
                })
            });
            if (res.ok) {
                await fetchQueue();
                await fetchHistory();
                await fetchAnalytics();
                setNotification({ message: `Service successfully completed`, type: "success" });
            } else {
                const errorData = await res.json();
                setNotification({ message: `Error: ${errorData.details || errorData.error || 'Failed to complete service'}`, type: "error" });
            }
        } catch (err) { console.error("Failed to complete token", err); }
    };

    const handleVerifyDocs = async (id) => {
        try {
            const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/${id}/verify-docs`, {
                method: "PUT",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${sessionStorage.getItem("authToken")}`
                }
            });
            if (res.ok) {
                await fetchQueue();
                setNotification({ message: `Documents verified successfully`, type: "success" });
            }
        } catch (err) { console.error("Failed to verify docs", err); }
    };

    const handleRevokeClick = (id) => {
        setRevokeTargetId(id);
        setRevokeModalOpen(true);
    };

    const confirmRevokeToken = async () => {
        if (!revokeTargetId) return;
        try {
            const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/${revokeTargetId}`, {
                method: "DELETE",
                headers: { 
                    "Authorization": `Bearer ${sessionStorage.getItem("authToken")}`
                }
            });
            if (res.ok) {
                setRevokeModalOpen(false);
                setRevokeTargetId(null);
                await fetchQueue();
                setNotification({ message: `Token revoked successfully.`, type: "warning" });
            }
        } catch (err) { console.error("Failed to revoke token", err); }
    };

    const handleNoShow = async (id) => {
        try {
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_HOST}/api/tokens/${id}/status`, {
                method: "PUT",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${sessionStorage.getItem("authToken")}`
                },
                body: JSON.stringify({ 
                    status: "Missed",
                    servedBy: user?._id || user?.id 
                })
            });
            if (res.ok) {
                await fetchQueue();
                await fetchHistory();
                await fetchAnalytics();
                setNotification({ message: `Marked as No-Show`, type: "warning" });
            }
        } catch (err) { console.error("Failed to mark no-show", err); }
    };


    const handleTransfer = async () => {
        if (!servingToken) return;
        if (!transferData.targetDepId || !transferData.targetService) {
            setNotification({ message: "Please select department and service", type: "error" });
            return;
        }

        try {
            const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const targetDepName = departments[org.type]?.find(d => d.id === transferData.targetDepId)?.name || "Department";

            const payload = {
                targetOrgId: org.id || org._id,
                targetDepId: transferData.targetDepId,
                targetOrgName: org.name,
                targetDepName: targetDepName,
                targetService: transferData.targetService,
                staffId: user?._id || user?.id
            };

            const res = await fetch(`${API_HOST}/api/tokens/${servingToken._id}/transfer`, {
                method: "POST",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${sessionStorage.getItem("authToken")}` 
                },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setNotification({ message: `Customer routed successfully to ${targetDepName}`, type: "success" });
                setIsTransferModalOpen(false);
                setTransferData({ targetDepId: "", targetService: "" });
                await fetchQueue();
                fetchHistory();
            } else {
                const err = await res.json();
                setNotification({ message: err.error || "Routing failed", type: "error" });
            }
        } catch (err) {
            console.error("Transfer error:", err);
            setNotification({ message: "Network error during routing", type: "error" });
        }
    };

    const handleAddWalkIn = async (overrides = null) => {
        try {
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const oId = org?.id || org?._id;
            // Always use the current dep.id — never rely on stale newCustomer.depId
            const dId = dep?.id || dep?._id;
            
            const payload = {
                name: overrides?.name || newCustomer.name || "Walk-in Customer",
                service: overrides?.service || newCustomer.service || (serviceData[dId]?.[0]?.name || "General service"),
                priority: overrides?.priority || newCustomer.priority || "Regular",
                orgId: oId,
                depId: dId
            };
            const res = await fetch(`${API_HOST}/api/tokens`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                if (!overrides) {
                    setIsDrawerOpen(false);
                    setNewCustomer({ name: "", service: serviceData[dId]?.[0]?.name || "", priority: "Regular", depId: dId });
                    await fetchQueue();
                    setNotification({ message: "Walk-in customer added", type: "success" });
                }
                return true;
            } else {
                const errText = await res.text();
                console.error("Walk-in POST failed:", res.status, errText);
                return false;
            }
        } catch (err) {
            console.error("Failed to add walk-in", err);
            return false;
        }
    };

    const handleRefillQueue = async () => {
        if (!org || !dep) { setNotification({ message: "Missing org/department context", type: "error" }); return; }
        const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const oId = org?.id || org?._id;
        const dId = dep?.id || dep?._id;

        setNotification({ message: `Adding 3 demo users...`, type: "info" });
        try {
            const services = serviceData[dId] || [{ name: "General Service" }];
            const names = ["Aayush Sharma", "Binita Karki", "Chandra Thapa", "Deepa Rai", "Eshwar Poudel"];
            
            const promises = Array.from({ length: 3 }).map((_, i) => {
                const service = services[Math.floor(Math.random() * services.length)].name;
                const name = names[Math.floor(Math.random() * names.length)];
                return fetch(`${API_HOST}/api/tokens`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: `${name} (Demo)`, service, priority: "Regular", orgId: oId, depId: dId })
                });
            });

            const results = await Promise.all(promises);
            const successCount = results.filter(r => r.ok).length;

            if (successCount > 0) {
                // Instantly fetch queue to show results
                const qRes = await fetch(`${API_HOST}/api/tokens/queue/${oId}/${dId}?t=${Date.now()}`);
                if (qRes.ok) {
                    const freshQueue = await qRes.json();
                    setQueue(freshQueue);
                    setLastSynced(new Date().toLocaleTimeString());
                }
                setNotification({ message: `Successfully added ${successCount} demo users!`, type: "success" });
            }
        } catch (err) {
            console.error("Refill failed", err);
            setNotification({ message: "Failed to refill demo queue", type: "error" });
        }
    };

    const orgDeps = org ? (departments[org.type] || []) : [];
    const availableServices = serviceData[newCustomer.depId] || [];
    const modalDeps = departments[selectedOrgType] || [];

    // --- Dynamic Stats ---
    const servedToday = actionHistory.totalServedToday;
    const totalActiveCount = queue.length;
    const avgWaitMins = totalActiveCount > 0 ? Math.max(5, totalActiveCount * 5) : 0;

    const stats = [
        { label: "Tokens Served Today", value: actionHistory.totalServedToday?.toString() || "0", icon: <Icons.CheckCircle />, color: "green" },
        { label: "Total Served (Lifetime)", value: actionHistory.totalServedAllTime?.toString() || "0", icon: <Icons.Clock />, color: "blue" },
        { label: "Current Wait Time", value: `${avgWaitMins} mins`, icon: <Icons.Hourglass />, color: "orange" },
        { label: "Queue Length", value: totalActiveCount.toString(), icon: <Icons.Users />, color: "purple" }
    ];
;

    return (

        <div className="staff-shell" style={{ display: 'block', minHeight: '100vh', background: '#f8fafc' }}>
            {notification && (
                <div className={`notification-toast ${notification.type}`}>
                    {notification.message}
                </div>
            )}
            <nav className="staff-nav">
                <div className="nav-left">
                    <div className="logo-box" style={{ background: 'transparent' }}>
                        <Logo size={40} color="var(--staff-primary)" strokeWidth={3} />
                    </div>
                    <div className="logo-text">
                        <h2>Sajilo Pālo</h2>
                        <span>Staff Portal</span>
                    </div>
                </div>

                <div className="nav-center">
                    {/* Department Switcher */}
                    <div className="nav-info-item">
                        <label>Service Area</label>
                        <select
                            value={selectedDepId}
                            onChange={(e) => {
                                setSelectedDepId(e.target.value);
                                setNotification({ message: `Switched to ${orgDeps.find(d => d.id === e.target.value)?.name || 'New area'}`, type: "info" });
                            }}
                            className="dept-switcher-select"
                        >
                            {orgDeps.map(d => (
                                <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="nav-info-item">
                        <label>Assigned Counter</label>
                        {isCounterEditing ? (
                            <select
                                value={assignedCounter}
                                onChange={(e) => updateCounter(e.target.value)}
                                onBlur={() => setIsCounterEditing(false)}
                                autoFocus
                                style={{ background: '#ecfdf5', border: '1px solid #0ca39a', borderRadius: '4px', padding: '2px 4px', fontSize: '0.9em', fontWeight: 'bold' }}
                            >
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => <option key={n} value={n.toString()}>Counter {n}</option>)}
                            </select>
                        ) : (
                            <strong
                                onClick={() => setIsCounterEditing(true)}
                                style={{ cursor: 'pointer', borderBottom: '1px dashed #0ca39a' }}
                                title="Click to change counter"
                            >
                                Counter {assignedCounter}
                            </strong>
                        )}
                    </div>
                    <div className="nav-info-item">
                        <label>Department</label>
                        <strong>
                            {dep.name} 
                            {!isStaff && (
                                <span 
                                    style={{ fontSize: '0.7em', color: '#0ca39a', cursor: 'pointer', marginLeft: '0.5rem' }} 
                                    onClick={() => setShowDeptModal(true)}
                                >
                                    (Switch)
                                </span>
                            )}
                        </strong>
                    </div>
                    <div className="nav-info-item">
                        <label>Organization</label>
                        <strong>{org.name} ({org.type})</strong>
                    </div>
                </div>

                <div className="nav-right">
                    <button className="nav-icon-btn"><Icons.Bell /><span className="notif-badge">4</span></button>
                    <button className="logout-trigger-refined staff" onClick={() => { logout(); navigate("/login"); }} title="Sign Out">
                        <Icons.LogOut />
                        <span className="nav-btn-text">Sign Out</span>
                    </button>
                    <div className="staff-profile">
                        <div className="staff-avatar">{(user.name || "Staff").split(' ').map(n => n[0]).join('')}</div>
                        <div className="staff-info">
                            <strong>{user.name || "Staff Member"}</strong>
                            <span>Staff ID: ST-{(user?._id || user?.id || "1234").slice(-4).toUpperCase()}</span>
                        </div>
                    </div>
                </div>
            </nav>
            <main className="staff-main">
                <header className="staff-header">
                    <div className="header-titles">
                        <h1>{activeTab === 'queue' ? 'Queue Management' : 'Performance Analytics'}</h1>
                        <div className="live-sync-indicator">
                            <span className="sync-dot"></span>
                            <span>Live Sync Active • Last updated {lastSynced || 'just now'}</span>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button className="btn-add-walkin" style={{ background: '#6366f1', color: 'white' }} onClick={handleRefillQueue}>
                            <Icons.FastForward /> Seed Demo Users
                        </button>
                        <button className="btn-add-walkin" style={{ background: '#0ca39a', color: 'white' }} onClick={() => window.open(`/display?orgId=${org.id || org._id}`, '_blank')}>
                            <Icons.Monitor /> Open Public Display
                        </button>
                        <button className="btn-add-walkin" style={{ background: '#0ca39a', color: 'white' }} onClick={() => {
                            setNewCustomer({ name: "", service: serviceData[dep.id]?.[0]?.name || "", priority: "Regular", depId: dep.id });
                            setIsDrawerOpen(true);
                        }}>
                            <Icons.Plus /> Register Walk-in
                        </button>
                    </div>
                </header>

                <div className="dashboard-tabs-container">
                    <button 
                        className={`dash-tab ${activeTab === 'queue' ? 'active' : ''}`} 
                        onClick={() => setActiveTab('queue')}
                    >
                        <Icons.Users /> Live Queue
                    </button>
                    <button 
                        className={`dash-tab ${activeTab === 'analytics' ? 'active' : ''}`} 
                        onClick={() => {
                            setActiveTab('analytics');
                            fetchAnalytics();
                        }}
                    >
                        <Icons.Monitor /> Reviews & Analytics
                    </button>
                </div>

                {activeTab === 'queue' ? (
                    <>
                        <div className="stats-grid">
                            <div className="stat-card green">
                                <div className="stat-content">
                                    <label>Waiting Now</label>
                                    <h2>{queue.filter(t => t.status === "Waiting").length}</h2>
                                </div>
                                <div className="stat-icon-box"><Icons.Users /></div>
                            </div>
                            <div className="stat-card blue">
                                <div className="stat-content">
                                    <label>Total Served</label>
                                    <h2>{actionHistory.totalServedAllTime}</h2>
                                    <small style={{ fontSize: '0.8rem', opacity: 0.8 }}>Served Today: {actionHistory.totalServedToday}</small>
                                </div>
                                <div className="stat-icon-box"><Icons.CheckCircle /></div>
                            </div>
                            <div className="stat-card purple">
                                <div className="stat-content">
                                    <label>Active Queue</label>
                                    <h2>{queue.length}</h2>
                                </div>
                                <div className="stat-icon-box"><Icons.FastForward /></div>
                            </div>
                        </div>

                        <div className="dashboard-grid">
                    <div className="queue-section">
                        <div className="section-head">
                            <h3>Active Queue</h3>
                        </div>
                        
                        {queue.length === 0 ? (
                            <div className="zen-empty-state">
                                <div className="zen-icon">✨</div>
                                <h4>All caught up!</h4>
                                <p>There are no active tokens in the {dep.name} queue right now.</p>
                            </div>
                        ) : (
                            <div className="queue-list">
                                {queue.map((token, index) => (
                                    <div key={token._id} className={`queue-row ${token.status === "Next" ? 'active' : ''}`}>
                                        <div className="row-rank">{index + 1}</div>
                                        <div className="row-info">
                                            <div className="row-id-box">
                                                <strong>{token.tokenId}</strong>
                                                <span className={`badge ${token.priority.toLowerCase()}`}>{token.priority}</span>
                                                {token.status === "Next" && (
                                                    <span className={`badge next ${!token.isVerified ? 'calling' : ''}`}>
                                                        {!token.isVerified ? 'Awaiting Arrival' : 'Serving'}
                                                    </span>
                                                )}
                                                {token.isReentry && (
                                                    <span className="badge penalty" style={{ background: '#fff1f2', color: '#e11d48', border: '1px solid #fda4af' }}>
                                                        <Icons.AlertCircle /> Penalty Applied
                                                    </span>
                                                )}
                                            </div>
                                            <div className="row-meta">
                                                <span><Icons.Clock /> {new Date(token.issuedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                <span><Icons.FastForward /> {token.service}</span>
                                                {token.documents?.length > 0 && (
                                                    <span style={{ color: '#0ca39a', fontWeight: '600', paddingLeft: '0.5rem', borderLeft: '1px solid #e2e8f0' }}>
                                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                                                        {token.documents.length} Docs Attached
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="row-actions">
                                            {token.documents?.length > 0 && (
                                                <button 
                                                    className="act-btn view-minimal" 
                                                    onClick={() => {
                                                        const doc = token.documents[0];
                                                        const fileUrl = doc.fileUrl || doc.url;
                                                        const hostPrefix = import.meta.env.VITE_API_URL || 'http://localhost:4000';
                                                        const fullUrl = (fileUrl && fileUrl.startsWith('/')) ? `${hostPrefix}${fileUrl}` : fileUrl;
                                                        window.open(fullUrl, '_blank');
                                                    }}
                                                    title="View Attached Documents"
                                                >
                                                    <Icons.Monitor /> View Docs
                                                </button>
                                            )}
                                            {token.status === "Waiting" ? (
                                                <button className="act-btn call" onClick={() => handleCallToken(token._id)}>
                                                    <Icons.Bell /> Call Next
                                                </button>
                                            ) : (
                                                <>
                                                    <button className="act-btn recall" onClick={() => handleRecall(token._id)}>
                                                        <Icons.Phone /> Call Again
                                                    </button>
                                                    <button className="act-btn serve" onClick={() => handleServeToken(token._id)}>
                                                        <Icons.Check /> Finish
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <aside className="side-panel">
                        {servingToken ? (
                            <div className="next-card serving-active">
                                <div className="now-serving-badge neon-border-pulse">
                                    <div className="badge-header">
                                        <div className="pulse-indicator"></div>
                                        <span>{t.servingNow}</span>
                                    </div>
                                </div>
                                <div className="next-token-display">
                                    <div className="next-number">{servingToken.tokenId}</div>
                                    <span className={`badge ${servingToken.priority.toLowerCase()}`}>{servingToken.priority}</span>
                                </div>
                                
                                {!servingToken.isVerified ? (
                                    <div className={`service-timer-box arrival ${arrivalTimer <= 10 ? 'urgent' : ''}`}>
                                        <Icons.Hourglass />
                                        <span>0:{(arrivalTimer % 60).toString().padStart(2, '0')}</span>
                                        <label>Arrival Deadline</label>
                                    </div>
                                ) : (
                                    <div className="service-timer-box">
                                        <Icons.Clock />
                                        <span>{Math.floor(activeTimer / 60)}:{(activeTimer % 60).toString().padStart(2, '0')}</span>
                                        <label>Service Duration</label>
                                    </div>
                                )}

                                <div className="next-details-compact">
                                    <div className="detail-row"><Icons.Users /> {servingToken.name}</div>
                                    <div className="detail-row" style={{ color: '#0ca39a', fontWeight: 'bold' }}>{servingToken.service}</div>
                                </div>
                                
                                {servingToken.documents && servingToken.documents.length > 0 && (
                                    <div className="document-review-panel">
                                        <div className="doc-review-header">
                                            <h4>Attached Documents ({servingToken.documents.length})</h4>
                                            {servingToken.docsVerified ? (
                                                <span className="doc-status verified"><Icons.CheckCircle /> Verified</span>
                                            ) : (
                                                <span className="doc-status pending"><Icons.Hourglass /> Pending</span>
                                            )}
                                        </div>
                                        <div className="doc-list">
                                            {servingToken.documents.map((doc, idx) => {
                                                // Resolve URL mapping safely
                                                const fileUrl = doc.fileUrl || doc.url;
                                                const hostPrefix = import.meta.env.VITE_API_URL || 'http://localhost:4000';
                                                // If URL is relative /uploads/..., prepend host automatically
                                                const fullUrl = (fileUrl && fileUrl.startsWith('/')) ? `${hostPrefix}${fileUrl}` : fileUrl;
                                                
                                                return (
                                                    <div key={idx} className="doc-item">
                                                        <Icons.Monitor />
                                                        <a href={fullUrl} target="_blank" rel="noreferrer" className="doc-link">
                                                            {doc.fileName || `Document ${idx+1}`}
                                                        </a>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        {!servingToken.docsVerified && (
                                            <div className="doc-actions">
                                                <button className="btn-verify-docs" onClick={() => handleVerifyDocs(servingToken._id)}>
                                                    <Icons.CheckCircle /> Approve
                                                </button>
                                                <button className="btn-revoke-docs" onClick={() => handleRevokeClick(servingToken._id)}>
                                                    <Icons.AlertCircle /> Flag / Revoke
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="serving-actions-grid">
                                    {!servingToken.isVerified ? (
                                        <>
                                            <button className="srv-btn recall" onClick={() => handleRecall(servingToken._id)}>
                                                <Icons.Bell /> Call Again
                                            </button>
                                            <button className="srv-btn scan-trigger-serving" onClick={() => setShowScanner(true)} style={{ background: '#6366f1', color: 'white' }}>
                                                <Icons.Camera /> Scan Digital Ticket
                                            </button>
                                            <button 
                                                className="srv-btn serve" 
                                                style={{ background: '#0ca39a', color: 'white' }}
                                                onClick={async () => {
                                                    const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
                                                    try {
                                                        const res = await fetch(`${API_HOST}/api/tokens/${servingToken._id}/status`, {
                                                            method: 'PUT',
                                                            headers: { 
                                                                'Content-Type': 'application/json',
                                                                'Authorization': `Bearer ${sessionStorage.getItem("authToken")}`
                                                            },
                                                            body: JSON.stringify({ 
                                                                status: 'Next', 
                                                                isVerified: true,
                                                                counter: assignedCounter 
                                                            })
                                                        });
                                                        if (res.ok) {
                                                            await fetchQueue();
                                                            setNotification({ message: "Customer marked as arrived!", type: "success" });
                                                        } else {
                                                            const errData = await res.json();
                                                            setNotification({ message: errData.error || "Failed to mark arrival", type: "error" });
                                                        }
                                                    } catch (err) {
                                                        console.error("Arrival verification error:", err);
                                                        setNotification({ message: "Network error during arrival verification", type: "error" });
                                                    }
                                                }}
                                            >
                                                <Icons.CheckCircle /> Mark Arrived
                                            </button>
                                            <button className={`srv-btn skip ${isGraceExpired ? 'ready' : ''}`} onClick={() => handleMarkMissed(servingToken._id)}>
                                                <Icons.LogOut /> {isGraceExpired ? 'Mark as Missed' : 'Skip'}
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <button className="srv-btn serve" onClick={() => handleServeToken(servingToken._id)}>
                                                <Icons.CheckCircle /> Finish Service
                                            </button>
                                            <button className="srv-btn transfer" style={{ background: '#3b82f6', color: 'white' }} onClick={() => setIsTransferModalOpen(true)}>
                                                <Icons.FastForward /> Transfer
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="next-card empty">
                                <div className="next-token-display standby">
                                    <div className="standby-icon">☕</div>
                                    <div className="next-number">Ready</div>
                                </div>
                                <p className="standby-text">Waiting for next customer</p>
                                <div className="standby-actions">
                                    <button className="btn-call-next primary" onClick={handleCallNext} disabled={queue.length === 0}>
                                        <Icons.ArrowRight /> Call Next Customer
                                    </button>
                                    <button className="btn-scan-trigger" onClick={() => setShowScanner(true)}>
                                        <Icons.Camera /> Scan Digital Ticket
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* QR Scanner Modal Overlay */}
                        {showScanner && (
                            <div className="scanner-overlay">
                                <div className="scanner-modal">
                                    <div className="scanner-head">
                                        <h3><Icons.Camera /> Verification Scanner</h3>
                                        <button className="btn-close-scanner" onClick={() => setShowScanner(false)}>✕</button>
                                    </div>
                                    <div id="qr-reader" className="qr-reader-frame"></div>
                                    
                                    <div className="scanner-footer">
                                        <p>Point customer's QR at the camera</p>
                                        <div className="simulation-box">
                                            <label>Testing without camera?</label>
                                            <button className="btn-simulate-scan" onClick={() => {
                                                if (queue.length > 0) {
                                                    const testData = `SAJILO|${queue[0]._id}|${queue[0].tokenId}`;
                                                    onScanSuccess(testData);
                                                } else {
                                                    setScanError("No tokens in queue to simulate.");
                                                }
                                            }}>
                                                Simulate Success Scan
                                            </button>
                                        </div>
                                        {scanError && <div className="scan-error-msg">{scanError}</div>}
                                        {scanSuccessMsg && <div className="scan-success-msg" style={{ color: '#10b981', background: '#ecfdf5', padding: '10px', borderRadius: '8px', marginTop: '10px', fontWeight: 'bold', textAlign: 'center', border: '1px solid #10b981' }}>{scanSuccessMsg}</div>}
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="history-panel-refined">
                            <div className="panel-head">
                                <h3>Recent Activity</h3>
                                <button className="clear-link" onClick={() => { setActionHistory({ history: [], totalServedToday: 0 }); localStorage.removeItem("actionHistory"); }}>Clear</button>
                            </div>
                            <div className="history-list">
                                {actionHistory.history.length === 0 ? (
                                    <p className="empty-hint">No recent actions</p>
                                ) : (
                                    actionHistory.history.map((item, idx) => (
                                        <div key={idx} className="history-item">
                                            <div className="hist-main">
                                                <strong>{item.tokenId}</strong>
                                                <span>{item.service}</span>
                                            </div>
                                            <div className="hist-meta">
                                                <span className={`hist-status ${item.status.toLowerCase()}`}>{item.status}</span>
                                                <label>{new Date(item.completedAt || item.issuedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</label>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </aside>
                </div>
            </>
                ) : (
                    <AnalyticsView data={analyticsData} isLoading={isAnalyticsLoading} />
                )}
            </main>


            {isDrawerOpen && (
                <div className="drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
                    <div className="drawer-content" onClick={e => e.stopPropagation()}>
                        <header className="drawer-header">
                            <h2>Add Customer</h2>
                        </header>
                        <div className="drawer-body">
                            <input type="text" value={newCustomer.name} onChange={e => setNewCustomer({ ...newCustomer, name: e.target.value })} placeholder="Customer Name" style={{ width: '100%', padding: '0.8rem', marginBottom: '1rem', borderRadius: '8px', border: '1px solid #ddd' }} />
                            <select style={{ width: '100%', padding: '0.8rem', marginBottom: '1rem', borderRadius: '8px', border: '1px solid #ddd' }} value={newCustomer.depId} onChange={e => setNewCustomer({ ...newCustomer, depId: e.target.value, service: serviceData[e.target.value]?.[0]?.name || "" })}>
                                {orgDeps.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                            <select style={{ width: '100%', padding: '0.8rem', marginBottom: '1rem', borderRadius: '8px', border: '1px solid #ddd' }} value={newCustomer.service} onChange={e => setNewCustomer({ ...newCustomer, service: e.target.value })}>
                                {availableServices.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                            </select>
                            <button className="btn-save-drawer" onClick={handleAddWalkIn} style={{ width: '100%', padding: '1rem', background: '#0ca39a', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}>Generate Token</button>
                        </div>
                    </div>
                </div>
            )}

            {showDeptModal && (
                <div className="drawer-overlay" onClick={() => (profileDepId || !isStaff) && setShowDeptModal(false)}>
                    <div className="drawer-content" style={{ width: '500px' }} onClick={e => e.stopPropagation()}>
                        <header className="drawer-header"><h2>{isStaff ? 'Select Department' : 'Select Context'}</h2></header>
                        <div className="drawer-body">
                            {!isStaff && ['Bank', 'Hospital', 'Govt Office'].map(type => (
                                <button
                                    key={type}
                                    onClick={() => setSelectedOrgType(type)}
                                    style={{
                                        width: '100%',
                                        padding: '0.8rem',
                                        marginBottom: '0.5rem',
                                        borderRadius: '8px',
                                        background: selectedOrgType === type ? '#e0e7ff' : '#f8fafc',
                                        border: '1px solid #ddd',
                                        color: '#1e293b',
                                        fontWeight: '600'
                                    }}
                                >
                                    {type}
                                </button>
                            ))}
                            <div style={{ marginTop: isStaff ? '0' : '1rem' }}>
                                {modalDeps.map(d => (
                                    <div key={d.id} onClick={() => {
                                        if (isStaff) {
                                            setSelectedDepId(d.id);
                                            setShowDeptModal(false);
                                        } else {
                                            const newOrg = organizations.find(o => o.type === selectedOrgType) || org;
                                            const updatedUser = { ...user, depId: d.id, orgId: newOrg.id };
                                            localStorage.setItem("currentUser", JSON.stringify(updatedUser));
                                            window.location.reload();
                                        }
                                    }} style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px', marginBottom: '0.5rem', cursor: 'pointer', background: selectedDepId === d.id ? '#ecfdf5' : 'white' }}>
                                        <strong>{d.name}</strong>
                                        {selectedDepId === d.id && <span style={{ float: 'right', color: '#0ca39a' }}><Icons.CheckCircle /></span>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Premium Transfer Drawer */}
            {isTransferModalOpen && servingToken && (
                <div className="drawer-overlay" onClick={() => setIsTransferModalOpen(false)}>
                    <div className="drawer-panel transfer-drawer" onClick={e => e.stopPropagation()}>
                        <div className="drawer-header">
                            <div className="header-title-group">
                                <Icons.FastForward />
                                <div>
                                    <h3>Service Routing</h3>
                                    <p>Multi-Token Chaining</p>
                                </div>
                            </div>
                            <button className="btn-close-drawer" onClick={() => setIsTransferModalOpen(false)}><Icons.X /></button>
                        </div>
                        
                        <div className="drawer-content">
                            {/* Route Preview Card */}
                            <div className="route-preview-card">
                                <h4>Current Journey</h4>
                                <div className="journey-viz">
                                    <div className="journey-node active">
                                        <div className="node-icon"><Icons.CheckCircle /></div>
                                        <div className="node-info">
                                            <span className="node-label">Current</span>
                                            <span className="node-value">{dep?.name || "Original Services"}</span>
                                        </div>
                                    </div>
                                    <div className="journey-path"></div>
                                    <div className="journey-node next">
                                        <div className="node-icon">{transferData.targetDepId ? <Icons.FastForward /> : <Icons.Hourglass />}</div>
                                        <div className="node-info">
                                            <span className="node-label">Next Destination</span>
                                            <span className="node-value">
                                                {transferData.targetDepId 
                                                    ? (departments[org?.type]?.find(d => d.id === transferData.targetDepId)?.name)
                                                    : "Select Department..."
                                                }
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="transfer-section">
                                <label className="section-label">Target Department</label>
                                <div className="dept-selection-grid">
                                    {(departments[org?.type] || []).filter(d => d.id !== dep?.id).map((d) => (
                                        <div 
                                            key={d.id} 
                                            className={`premium-dept-card ${transferData.targetDepId === d.id ? 'active' : ''}`}
                                            onClick={() => setTransferData({ targetDepId: d.id, targetService: serviceData[d.id]?.[0]?.name || "" })}
                                        >
                                            <div className="card-check"><Icons.Check /></div>
                                            <div className="card-icon">{d.icon}</div>
                                            <div className="card-meta">
                                                <span className="name">{d.name}</span>
                                                <span className="status">Available</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            
                            {transferData.targetDepId && (
                                <div className="transfer-section animate-slide-up">
                                    <label className="section-label">Select Specific Service</label>
                                    <div className="service-select-wrapper">
                                        <select 
                                            value={transferData.targetService} 
                                            onChange={(e) => setTransferData({...transferData, targetService: e.target.value})}
                                            className="premium-select"
                                        >
                                            {(serviceData[transferData.targetDepId] || []).map((s, i) => (
                                                <option key={i} value={s.name}>{s.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            )}

                            <div className="transfer-footer">
                                <button 
                                    className={`btn-execute-transfer ${transferData.targetDepId ? 'ready' : 'disabled'}`}
                                    onClick={handleTransfer}
                                    disabled={!transferData.targetDepId}
                                >
                                    <span>Process Handover</span>
                                    <Icons.ArrowRight />
                                </button>
                                <p className="footer-note">
                                    <Icons.AlertCircle /> Patient will be automatically notified on their mobile app.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {/* Confirmation Modal */}
            <ConfirmModal 
                isOpen={isRevokeModalOpen}
                title="Revoke Token"
                message="Are you sure you want to revoke this queue ticket? This is typically done if uploaded documents are invalid or fraudulent. This action cannot be undone."
                onConfirm={confirmRevokeToken}
                onCancel={() => setRevokeModalOpen(false)}
                type="danger"
            />
        </div>
    );
}

// --- Analytics & Review View Component ---
const AnalyticsView = ({ data, isLoading }) => {
    const COLORS = ['#ef4444', '#f97316', '#fbbf24', '#84cc16', '#10b981'];

    // Map rating distribution to chart data
    const pieData = [1, 2, 3, 4, 5].map(rating => {
        const found = data.ratingDist?.find(d => d._id === rating);
        return { name: `${rating} Star`, value: found ? found.count : 0 };
    });

    if (isLoading) return <div className="analytics-loading">Calculating Performance Metrics...</div>;

    return (
        <div className="analytics-dashboard animate-fade-in">
            <div className="analytics-stats-row">
                <div className="stat-pill glass">
                    <label>Average Rating</label>
                    <div className="pill-value">
                        <span className="rating-num">{data.stats?.avgRating || "0.0"}</span>
                        <div className="stars-mini">
                            {[1, 2, 3, 4, 5].map(s => (
                                <span key={s} className={`star-icon ${s <= Math.round(data.stats?.avgRating || 0) ? 'filled' : ''}`}>★</span>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="stat-pill glass">
                    <label>Total Reviews</label>
                    <div className="pill-value">{data.stats?.totalRated || 0}</div>
                </div>
                <div className="stat-pill glass">
                    <label>Response Rate</label>
                    <div className="pill-value">
                        {data.stats?.totalServed > 0 
                            ? Math.round((data.stats.totalRated / data.stats.totalServed) * 100) 
                            : 0}%
                    </div>
                </div>
            </div>

            <div className="analytics-grid-layout">
                <div className="chart-card glass">
                    <div className="card-head">
                        <h3>Satisfaction Breakdown</h3>
                        <p>Customer rating distribution</p>
                    </div>
                    <div className="chart-container-large">
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip 
                                    contentStyle={{ background: 'rgba(15, 23, 42, 0.9)', border: 'none', borderRadius: '12px', color: 'white' }}
                                    itemStyle={{ color: 'white' }}
                                />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="chart-card glass">
                    <div className="card-head">
                        <h3>Service Volume</h3>
                        <p>Tokens completed vs rated</p>
                    </div>
                    <div className="chart-container-large">
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={[
                                { name: 'Completed', value: data.stats?.totalServed || 0, fill: '#6366f1' },
                                { name: 'Rated', value: data.stats?.totalRated || 0, fill: '#0ca39a' }
                            ]}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" />
                                <YAxis stroke="rgba(255,255,255,0.5)" />
                                <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} />
                                <Bar dataKey="value" radius={[8, 8, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="feedback-panel-horizontal chart-card glass">
                    <div className="card-head">
                        <h3>Recent Reviews</h3>
                        <p>What customers are saying</p>
                    </div>
                    <div className="feedback-list-scroller">
                        {data.recentReviews?.length === 0 ? (
                            <div className="empty-reviews">No ratings received yet.</div>
                        ) : (
                            data.recentReviews?.map((review, idx) => (
                                <div key={idx} className="review-card-modern">
                                    <div className="review-top">
                                        <div className="reviewer-info">
                                            <div className="reviewer-avatar">
                                                {review.name?.charAt(0) || "P"}
                                            </div>
                                            <div>
                                                <strong>{review.name}</strong>
                                                <small>{new Date(review.completedAt).toLocaleDateString()}</small>
                                            </div>
                                        </div>
                                        <div className="review-badge-small">
                                            {[1, 2, 3, 4, 5].map(s => (
                                                <span key={s} className={`mini-star ${s <= review.rating ? 'active' : ''}`}>★</span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="review-body">
                                        <p>{review.feedback || <em>Rating only</em>}</p>
                                    </div>
                                    <div className="review-footer">
                                        <span>Ticket: {review.tokenId}</span>
                                        <span>Service: {review.service}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
