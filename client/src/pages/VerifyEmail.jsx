import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Logo from '../components/Logo';
import './Dashboard.css'; // Reusing premium animations and glass styles

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || "";
  
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isVerifying, setIsVerifying] = useState(false);
  const [canResend, setCanResend] = useState(false);
  const [timer, setTimer] = useState(60);
  
  const inputRefs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  useEffect(() => {
    if (!email) {
      navigate('/register');
    }
    
    // Resend Timer
    const countdown = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(countdown);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(countdown);
  }, [email, navigate]);

  const handleChange = (index, value) => {
    if (isNaN(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    // Move to next input
    if (value && index < 5) {
      inputRefs[index + 1].current.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs[index - 1].current.focus();
    }
  };

  const handleVerify = async (e) => {
    if (e) e.preventDefault();
    const otpValue = otp.join('');
    if (otpValue.length < 6) return;

    setIsVerifying(true);
    setStatus({ type: '', message: '' });

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${API_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: otpValue })
      });

      const data = await res.json();
      if (res.ok) {
        setStatus({ type: 'success', message: 'Email verified! Redirecting...' });
        // Save session
        sessionStorage.setItem('authToken', data.token);
        sessionStorage.setItem('currentUser', JSON.stringify(data.user));
        setTimeout(() => navigate('/dashboard'), 2000);
      } else {
        setStatus({ type: 'error', message: data.error || 'Verification failed' });
      }
    } catch (err) {
      setStatus({ type: 'error', message: 'Network error. Please try again.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;
    setStatus({ type: 'info', message: 'Sending new code...' });
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      await fetch(`${API_URL}/api/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      setStatus({ type: 'success', message: 'New code sent!' });
      setTimer(60);
      setCanResend(false);
    } catch (e) {
      setStatus({ type: 'error', message: 'Failed to resend code' });
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-logo" style={{ background: 'rgba(12,163,154,0.15)', backdropFilter: 'blur(10px)', border: '1px solid rgba(0,255,242,0.3)', padding: '12px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Logo size={40} color="#00fff2" />
        </div>
        
        <header className="auth-header">
           <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Verify <span className="highlight-name">Email</span></h1>
           <p style={{ opacity: 0.7, marginBottom: '1rem' }}>
             We've sent a 6-digit code to <br/> <strong>{email}</strong>
           </p>
        </header>

        {status.message && (
          <div className={`toast-notification ${status.type}`} style={{ position: 'relative', top: 0, right: 0, width: '100%', marginBottom: '2rem' }}>
            <div className="toast-content">
              <span>{status.message}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleVerify}>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '3rem' }}>
            {otp.map((digit, index) => (
              <input
                key={`otp-${index}`}
                ref={inputRefs[index]}
                type="text"
                maxLength="1"
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                style={{
                  width: '50px',
                  height: '60px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '2px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  textAlign: 'center',
                  color: 'white',
                  outline: 'none',
                  transition: 'all 0.2s'
                }}
                className="otp-input-premium"
              />
            ))}
          </div>

          <button 
            type="submit" 
            className="notif-toggle on" 
            disabled={isVerifying || otp.join('').length < 6}
            style={{ width: '100%', height: '54px', fontSize: '1.1rem', borderRadius: '15px' }}
          >
            {isVerifying ? 'Verifying...' : 'Verify & Continue'}
          </button>
        </form>

        <div style={{ marginTop: '2.5rem', fontSize: '0.9rem', opacity: 0.7 }}>
          Didn't receive the code?{' '}
          <button 
            onClick={handleResend} 
            disabled={!canResend}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: canResend ? 'var(--dash-primary)' : 'rgba(255,255,255,0.3)', 
              fontWeight: 'bold',
              cursor: canResend ? 'pointer' : 'not-allowed'
            }}
          >
            {canResend ? 'Resend' : `Resend in ${timer}s`}
          </button>
        </div>
      </div>
    </div>
  );
}
