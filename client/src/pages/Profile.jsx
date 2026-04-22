import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser, logout } from '../services/auth';
import Logo from '../components/Logo';
import './Dashboard.css'; // Reusing premium variables and glass effects

const Icons = {
    User: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
        </svg>
    ),
    Lock: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
    ),
    Mail: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
            <polyline points="22,6 12,13 2,6"></polyline>
        </svg>
    ),
    ChevronLeft: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
    ),
    Camera: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
            <circle cx="12" cy="13" r="4"></circle>
        </svg>
    ),
    Check: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
    )
};

export default function Profile() {
    const user = getCurrentUser();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: user?.name || '',
        bio: user?.bio || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const [status, setStatus] = useState({ type: '', message: '' });
    const [isSaving, setIsSaving] = useState(false);

    // Auto-dismiss logic for status notifications
    useEffect(() => {
        if (status.message) {
            const timer = setTimeout(() => {
                setStatus({ type: '', message: '' });
            }, 6000);
            return () => clearTimeout(timer);
        }
    }, [status]);

    useEffect(() => {
        if (!user) navigate('/login');
    }, [user, navigate]);

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
            return setStatus({ type: 'error', message: 'New passwords do not match' });
        }

        setIsSaving(true);
        setStatus({ type: '', message: '' });

        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_URL}/api/auth/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${sessionStorage.getItem('authToken')}`
                },
                body: JSON.stringify({
                    name: formData.name,
                    bio: formData.bio,
                    avatarUrl: user.avatarUrl, // Preserve or update
                    currentPassword: formData.currentPassword,
                    newPassword: formData.newPassword
                })
            });

            const data = await res.json();
            if (res.ok) {
                // Update local session info
                const updatedUser = { ...user, ...data.user };
                sessionStorage.setItem('currentUser', JSON.stringify(updatedUser));
                setStatus({ type: 'success', message: 'Profile updated successfully' });
                // Reset password fields
                setFormData(prev => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
            } else {
                setStatus({ type: 'error', message: data.error || 'Update failed' });
            }
        } catch (err) {
            setStatus({ type: 'error', message: 'Network error. Please try again.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleAvatarChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const uploadData = new FormData();
        uploadData.append('file', file);

        setStatus({ type: 'info', message: 'Uploading picture...' });

        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${API_URL}/api/uploads`, {
                method: 'POST',
                body: uploadData
            });

            const data = await res.json();
            if (res.ok) {
                // Now update the user profile with this URL
                const profileRes = await fetch(`${API_URL}/api/auth/profile`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${sessionStorage.getItem('authToken')}`
                    },
                    body: JSON.stringify({ avatarUrl: data.url })
                });

                if (profileRes.ok) {
                    const profData = await profileRes.json();
                    sessionStorage.setItem('currentUser', JSON.stringify({ ...user, avatarUrl: data.url }));
                    setStatus({ type: 'success', message: 'Profile picture updated!' });
                    window.location.reload(); // Refresh to sync avatar everywhere
                }
            } else {
                setStatus({ type: 'error', message: data.error || 'Upload failed' });
            }
        } catch (err) {
            setStatus({ type: 'error', message: 'Upload failed. Check file size/type.' });
        }
    };

    if (!user) return null;

    return (
        <div className="dashboard-shell">
            <nav className="dash-nav">
                <div className="nav-brand" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }}>
                    <div className="dash-logo-box" style={{ background: 'transparent' }}>
                        <Logo size={40} color="var(--dash-primary)" strokeWidth={3} />
                    </div>
                    <div className="brand-text">
                        <h2>Sajilo Pālo</h2>
                        <span>Profile Management</span>
                    </div>
                </div>
                <div className="nav-actions">
                    <button className="notif-toggle" onClick={() => navigate('/dashboard')}>
                        <Icons.ChevronLeft />
                        <span>Back to Dashboard</span>
                    </button>
                </div>
            </nav>

            <main className="dash-content">
                <header className="discovery-header" style={{ marginBottom: '3rem', display: 'flex', alignItems: 'center', gap: '2.5rem' }}>
                    <div className="profile-avatar-wrapper" style={{ position: 'relative' }}>
                        <div 
                            className="profile-avatar-big" 
                            style={{ 
                                width: '120px', 
                                height: '120px', 
                                borderRadius: '50%', 
                                background: 'var(--dash-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '3rem',
                                fontWeight: '900',
                                color: 'white',
                                border: '4px solid rgba(255,255,255,0.1)',
                                overflow: 'hidden',
                                boxShadow: '0 10px 25px rgba(0,0,0,0.3)'
                            }}
                        >
                            {user.avatarUrl ? (
                                <img src={`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}${user.avatarUrl}`} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                user.name[0]
                            )}
                        </div>
                        <label className="avatar-edit-badge" style={{ 
                            position: 'absolute', 
                            bottom: '5px', 
                            right: '5px', 
                            width: '36px', 
                            height: '36px', 
                            background: '#f59e0b', 
                            borderRadius: '50%', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center', 
                            color: 'white',
                            cursor: 'pointer',
                            boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                            border: '3px solid #1e293b'
                        }}>
                             <Icons.Camera />
                             <input type="file" hidden accept="image/*" onChange={handleAvatarChange} />
                        </label>
                    </div>
                    <div>
                        <h1 style={{ margin: 0 }}>Account <span className="highlight-name">Settings</span></h1>
                        <p style={{ margin: '0.5rem 0 0' }}>Manage your personal information and security preferences</p>
                    </div>
                </header>

                <div className="discovery-insights-grid" style={{ gridTemplateColumns: '1fr' }}>
                    <form onSubmit={handleSubmit} className="glass-card" style={{ maxWidth: '800px', margin: '0 auto', width: '100%' }}>
                        
                        {status.message && (
                            <div className={`toast-notification ${status.type}`} style={{ position: 'relative', top: 0, right: 0, width: '100%', marginBottom: '2rem' }}>
                                <div className="toast-content">
                                    <span>{status.message}</span>
                                </div>
                            </div>
                        )}

                        <section style={{ marginBottom: '3rem' }}>
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.5rem', color: 'var(--dash-primary)' }}>
                                <Icons.User /> Personal Information
                            </h3>
                            
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                <div className="input-group-premium">
                                    <label>Full Name</label>
                                    <input 
                                        type="text" 
                                        value={formData.name}
                                        onChange={e => setFormData({...formData, name: e.target.value})}
                                        required 
                                        placeholder="Your Name"
                                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', padding: '0.8rem', borderRadius: '12px', width: '100%' }}
                                    />
                                </div>
                                <div className="input-group-premium">
                                    <label>Email Address (Read Only)</label>
                                    <input 
                                        type="email" 
                                        value={user.email} 
                                        disabled 
                                        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.4)', padding: '0.8rem', borderRadius: '12px', width: '100%', cursor: 'not-allowed' }}
                                    />
                                </div>
                            </div>

                            <div className="input-group-premium" style={{ marginTop: '1.5rem' }}>
                                <label>Profile Bio</label>
                                <textarea 
                                    value={formData.bio}
                                    onChange={e => setFormData({...formData, bio: e.target.value})}
                                    placeholder="Tell us a bit about yourself..."
                                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', padding: '0.8rem', borderRadius: '12px', width: '100%', minHeight: '100px', resize: 'vertical' }}
                                />
                            </div>
                        </section>

                        <section style={{ marginBottom: '2rem' }}>
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.5rem', color: '#f59e0b' }}>
                                <Icons.Lock /> Security & Password
                            </h3>
                            <p style={{ fontSize: '0.85rem', opacity: 0.6, marginBottom: '1.5rem' }}>Leave new password fields blank if you don't wish to change it.</p>
                            
                            <div className="input-group-premium" style={{ marginBottom: '1.5rem' }}>
                                <label>Current Password</label>
                                <input 
                                    type="password" 
                                    value={formData.currentPassword}
                                    onChange={e => setFormData({...formData, currentPassword: e.target.value})}
                                    placeholder="Verify current password"
                                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', padding: '0.8rem', borderRadius: '12px', width: '100%' }}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                <div className="input-group-premium">
                                    <label>New Password</label>
                                    <input 
                                        type="password" 
                                        value={formData.newPassword}
                                        onChange={e => setFormData({...formData, newPassword: e.target.value})}
                                        placeholder="Min 6 characters"
                                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', padding: '0.8rem', borderRadius: '12px', width: '100%' }}
                                    />
                                </div>
                                <div className="input-group-premium">
                                    <label>Confirm New Password</label>
                                    <input 
                                        type="password" 
                                        value={formData.confirmPassword}
                                        onChange={e => setFormData({...formData, confirmPassword: e.target.value})}
                                        placeholder="Repeat new password"
                                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', padding: '0.8rem', borderRadius: '12px', width: '100%' }}
                                    />
                                </div>
                            </div>
                        </section>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '3rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '2rem' }}>
                            <button 
                                type="button" 
                                className="logout-trigger-refined" 
                                onClick={() => navigate('/dashboard')}
                                style={{ background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)', color: 'white' }}
                            >
                                Cancel
                            </button>
                            <button 
                                type="submit" 
                                className="notif-toggle on" 
                                disabled={isSaving}
                                style={{ minWidth: '160px', justifyContent: 'center', height: '48px', fontSize: '1rem' }}
                            >
                                {isSaving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
}
