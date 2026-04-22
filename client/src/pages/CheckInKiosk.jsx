import React, { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { QrCode, ArrowLeft, CheckCircle, AlertCircle, Loader2, Keyboard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import '../styles/CheckInKiosk.css';

const CheckInKiosk = () => {
    const [scanResult, setScanResult] = useState(null);
    const [isVerifying, setIsVerifying] = useState(false);
    const [error, setError] = useState(null);
    const [successData, setSuccessData] = useState(null);
    const [manualId, setManualId] = useState('');
    const [showManual, setShowManual] = useState(false);
    
    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
    const scannerRef = useRef(null);

    useEffect(() => {
        // Initialize Scanner on mount
        const scanner = new Html5QrcodeScanner('reader', {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0
        });

        scanner.render(onScanSuccess, onScanError);
        scannerRef.current = scanner;

        return () => {
            scanner.clear().catch(err => console.error("Failed to clear scanner", err));
        };
    }, []);

    const onScanSuccess = (decodedText) => {
        // decodedText should be the MongoDB ID of the token
        if (!isVerifying) {
            handleVerification(decodedText);
        }
    };

    const onScanError = (err) => {
        // We usually don't need to show errors for every failed frame scan
    };

    const handleVerification = async (tokenId) => {
        setIsVerifying(true);
        setError(null);
        
        try {
            const userData = JSON.parse(sessionStorage.getItem('user'));
            const response = await fetch(`${API_URL}/api/tokens/verify-arrival`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${sessionStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    tokenId,
                    staffId: userData?.uid
                })
            });

            const data = await response.json();

            if (response.ok) {
                setSuccessData(data.token);
                // Pause for success view
                setTimeout(() => {
                    setSuccessData(null);
                    setScanResult(null);
                }, 4000);
            } else {
                throw new Error(data.error || 'Verification failed');
            }
        } catch (err) {
            setError(err.message);
            setTimeout(() => setError(null), 5000);
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <div className="kiosk-shell">
            {/* Background HUD Graphics */}
            <div className="kiosk-grid-overlay"></div>
            
            <header className="kiosk-header">
                <button className="kiosk-back-btn" onClick={() => navigate(-1)}>
                    <ArrowLeft size={24} />
                </button>
                <div className="kiosk-branding">
                    <QrCode className="kiosk-logo-icon" size={32} />
                    <div>
                        <h1>Arrival Verification</h1>
                        <span>System Station Alpha</span>
                    </div>
                </div>
            </header>

            <main className="kiosk-main">
                {successData ? (
                    <div className="verification-success animate-zoom-in">
                        <div className="success-lottie-mock">
                            <CheckCircle size={80} />
                        </div>
                        <h2>Arrival Verified</h2>
                        <div className="token-reveal-card">
                            <span className="reveal-label">Token ID</span>
                            <span className="reveal-value">{successData.tokenId}</span>
                        </div>
                        <p>Welcome, <strong>{successData.name}</strong>. Please proceed to the waiting area. You will be called shortly at <strong>Counter {successData.counter}</strong>.</p>
                        <div className="progress-bar-auto-reset"></div>
                    </div>
                ) : (
                    <div className="scanner-container">
                        <div className="scanner-frame">
                            <div id="reader"></div>
                            <div className="scanner-overlay-gfx">
                                <div className="corner tl"></div>
                                <div className="corner tr"></div>
                                <div className="corner bl"></div>
                                <div className="corner br"></div>
                                <div className="scan-line"></div>
                            </div>
                        </div>

                        <div className="scanner-instructions">
                            {error ? (
                                <div className="kiosk-error animate-shake">
                                    <AlertCircle size={20} />
                                    <span>{error}</span>
                                </div>
                            ) : (
                                <>
                                    <h3>Position QR Code inside the frame</h3>
                                    <p>Ensure the code is clearly visible and within the scan area.</p>
                                </>
                            )}
                        </div>

                        <div className="kiosk-actions">
                            <button 
                                className={`kiosk-action-btn ${showManual ? 'active' : ''}`}
                                onClick={() => setShowManual(!showManual)}
                            >
                                <Keyboard size={20} />
                                <span>Manual Entry</span>
                            </button>
                        </div>

                        {showManual && (
                            <div className="manual-entry-box animate-slide-up">
                                <input 
                                    type="text" 
                                    placeholder="Enter MongoDB Token ID" 
                                    value={manualId}
                                    onChange={(e) => setManualId(e.target.value)}
                                    autoFocus
                                />
                                <button 
                                    disabled={!manualId || isVerifying}
                                    onClick={() => handleVerification(manualId)}
                                >
                                    {isVerifying ? <Loader2 className="animate-spin" /> : 'Verify'}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </main>

            <footer className="kiosk-footer">
                <div className="status-pill-group">
                    <div className="status-pill online">
                        <div className="dot"></div>
                        <span>Scanner Active</span>
                    </div>
                    <div className="status-pill secure">
                        <div className="dot"></div>
                        <span>Secure Link</span>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default CheckInKiosk;
