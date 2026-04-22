import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import LanguageToggle from '../components/LanguageToggle';
import { useLanguage } from '../context/LanguageContext';
import { translations } from '../translations';
import './LandingPage.css';

const Icons = {
    Clock: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
    ),
    Users: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
    ),
    Shield: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
        </svg>
    ),
    Zap: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
        </svg>
    ),
    BarChart: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="20" x2="12" y2="10"></line>
            <line x1="18" y1="20" x2="18" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="16"></line>
        </svg>
    ),
    CheckCircle: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
    ),
    ArrowRight: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
    ),
    Search: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
    )
};

export default function LandingPage() {
    const navigate = useNavigate();
    const { lang } = useLanguage();
    const t = translations[lang];
    const [searchQuery, setSearchQuery] = React.useState("");

    const handleSearch = (e) => {
        if (e.key === 'Enter' && searchQuery.trim()) {
            navigate(`/select-organization?query=${encodeURIComponent(searchQuery.trim())}`);
        }
    };

    return (
        <div className="landing-container">
            {/* Navigation */}
            <nav className="landing-nav">
                <div className="nav-content">
                    <div className="nav-brand">
                        <div className="brand-logo">
                            <Logo size={32} strokeWidth={2.5} />
                        </div>
                        <span className="brand-name">{t.brandName}</span>
                    </div>
                    <div className="nav-actions">
                        <LanguageToggle />
                        <Link to="/login" className="nav-link">{t.signIn}</Link>
                        <Link to="/register" className="nav-btn-primary">{t.getStarted}</Link>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="hero-section">
                <div className="hero-content">
                    <div className="hero-badge">
                        <Icons.Zap />
                        <span>AI-Powered Queue Management</span>
                    </div>
                    <h1 className="hero-title">
                        Smart Digital Token &<br />
                        Queue Management
                    </h1>
                    <p className="hero-description">
                        Transform your service delivery with intelligent queue management.
                        Real-time updates, AI predictions, and seamless digital experience.
                    </p>
                    <div className="hero-cta">
                        <button className="btn-hero-primary" onClick={() => navigate('/register')}>
                            Get Started Now
                            <Icons.ArrowRight />
                        </button>
                        <button className="btn-hero-secondary" onClick={() => navigate('/login')}>
                            Sign In
                        </button>
                    </div>


                    <div className="hero-stats">
                        <div className="stat-item">
                            <strong>42min</strong>
                            <span>Average Time Saved</span>
                        </div>
                        <div className="stat-divider"></div>
                        <div className="stat-item">
                            <strong>10K+</strong>
                            <span>Active Users</span>
                        </div>
                        <div className="stat-divider"></div>
                        <div className="stat-item">
                            <strong>99.9%</strong>
                            <span>Uptime</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section className="how-it-works">
                <div className="section-header">
                    <h2>How It Works</h2>
                    <p>Simple, fast, and efficient in just three steps</p>
                </div>
                <div className="steps-grid">
                    <div className="step-card">
                        <div className="step-icon step-1">
                            <Icons.Users />
                        </div>
                        <div className="step-number">1</div>
                        <h3>Select Service</h3>
                        <p>Choose your organization, department, and the service you need from our easy-to-navigate interface.</p>
                    </div>
                    <div className="step-card">
                        <div className="step-icon step-2">
                            <Icons.Clock />
                        </div>
                        <div className="step-number">2</div>
                        <h3>Get Digital Token</h3>
                        <p>Receive your digital token instantly with AI-predicted wait times. No more physical queues.</p>
                    </div>
                    <div className="step-card">
                        <div className="step-icon step-3">
                            <Icons.Shield />
                        </div>
                        <div className="step-number">3</div>
                        <h3>Track in Real-Time</h3>
                        <p>Monitor your queue position with real-time updates and notifications when it's your turn.</p>
                    </div>
                </div>
            </section>

            {/* Trusted Industries */}
            <section className="industries-section">
                <div className="section-header">
                    <h2>Trusted Across Industries</h2>
                    <p>Serving diverse sectors with excellence</p>
                </div>
                <div className="industries-grid">
                    <div className="industry-card hospital">
                        <div className="industry-icon">🏥</div>
                        <h3>Hospitals</h3>
                        <p>Streamline patient flow with appointment and walk-in management, emergency prioritization, and reduced waiting room congestion.</p>
                        <ul className="industry-features">
                            <li><Icons.CheckCircle /> OPD & Emergency tokens</li>
                            <li><Icons.CheckCircle /> Priority-based queuing</li>
                            <li><Icons.CheckCircle /> Department-wise tracking</li>
                        </ul>
                    </div>
                    <div className="industry-card bank">
                        <div className="industry-icon">🏦</div>
                        <h3>Banks</h3>
                        <p>Optimize customer service with multi-branch capacity management, VIP customer priority, and reduced branch capacity management.</p>
                        <ul className="industry-features">
                            <li><Icons.CheckCircle /> Account services, loans, deposits</li>
                            <li><Icons.CheckCircle /> VIP customer priority</li>
                            <li><Icons.CheckCircle /> Multi-branch management</li>
                        </ul>
                    </div>
                    <div className="industry-card govt">
                        <div className="industry-icon">🏛️</div>
                        <h3>Government Offices</h3>
                        <p>Enhance public services with transparent queue systems, document verification tracking, and improved service delivery efficiency.</p>
                        <ul className="industry-features">
                            <li><Icons.CheckCircle /> License, permits, certificates</li>
                            <li><Icons.CheckCircle /> Document submission tracking</li>
                            <li><Icons.CheckCircle /> Multi-desk workflows</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Why Choose */}
            <section className="why-choose">
                <div className="section-header">
                    <h2>Why Choose Sajilo Pālo?</h2>
                    <p>Powerful features that transform digital management</p>
                </div>
                <div className="features-grid">
                    <div className="feature-card">
                        <div className="feature-icon ai">
                            <Icons.Zap />
                        </div>
                        <h3>AI-Powered Predictions</h3>
                        <p>Machine learning algorithms predict wait times and optimize queue flow in real-time.</p>
                    </div>
                    <div className="feature-card">
                        <div className="feature-icon realtime">
                            <Icons.BarChart />
                        </div>
                        <h3>Real-Time Updates</h3>
                        <p>Live position tracking with instant notifications when your turn approaches.</p>
                    </div>
                    <div className="feature-card">
                        <div className="feature-icon zero">
                            <Icons.Clock />
                        </div>
                        <h3>Zero Physical Queues</h3>
                        <p>Eliminate crowded waiting areas. Arrive exactly when you're needed.</p>
                    </div>
                    <div className="feature-card">
                        <div className="feature-icon analytics">
                            <Icons.BarChart />
                        </div>
                        <h3>Analytics Dashboard</h3>
                        <p>Comprehensive insights for staff to optimize service delivery and efficiency.</p>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="cta-section">
                <div className="cta-content">
                    <h2>Ready to Transform Your Queue Management?</h2>
                    <p>Join hundreds of organizations already using Sajilo Pālo to deliver better customer experiences.</p>
                    <div className="cta-buttons">
                        <button className="btn-cta-primary" onClick={() => navigate('/register')}>
                            Get Started Today
                        </button>
                        <button className="btn-cta-secondary" onClick={() => navigate('/login')}>
                            Sign In
                        </button>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="landing-footer">
                <div className="footer-content">
                    <div className="footer-brand">
                        <div className="brand-logo">
                            <Logo size={28} strokeWidth={2.5} />
                        </div>
                        <span className="brand-name">Sajilo Pālo</span>
                        <p>Smart Digital Token & Queue Management<br />System for Modern Organizations</p>
                    </div>
                    <div className="footer-links">
                        <div className="footer-column">
                            <h4>Product</h4>
                            <a href="#">Features</a>
                            <a href="#">Pricing</a>
                            <a href="#">FAQ</a>
                            <a href="#">Demo</a>
                        </div>
                        <div className="footer-column">
                            <h4>Company</h4>
                            <a href="#">About</a>
                            <a href="#">Careers</a>
                            <a href="#">Contact</a>
                            <a href="#">Support</a>
                        </div>
                        <div className="footer-column">
                            <h4>Legal</h4>
                            <a href="#">Terms of Service</a>
                            <a href="#">Privacy Policy</a>
                            <a href="#">Security</a>
                        </div>
                    </div>
                </div>
                <div className="footer-bottom">
                    <p>© 2026 Sajilo Pālo. All rights reserved.</p>
                    <p>Powered by Antigravity</p>
                </div>
            </footer>
        </div>
    );
}
