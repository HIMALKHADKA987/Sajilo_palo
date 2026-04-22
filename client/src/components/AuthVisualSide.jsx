import React from 'react';
import '../styles/Auth.css';

const AuthVisualSide = () => {
    return (
        <div className="auth-info-side">
            <div className="info-content">
                <h2>Stop<br />Standing<br />In Queues</h2>
                <p>Join Sajilo Pālo and experience seamless, smart queue management. Track your position in real-time and regain control of your day.</p>
                
                <div className="queue-viz-container">
                    <svg viewBox="0 0 600 200" width="100%" height="100%">
                        <defs>
                            <linearGradient id="neonGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="transparent" />
                                <stop offset="50%" stopColor="#00fff2" />
                                <stop offset="100%" stopColor="transparent" />
                            </linearGradient>
                            <filter id="glow">
                                <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                                <feMerge>
                                    <feMergeNode in="coloredBlur"/>
                                    <feMergeNode in="SourceGraphic"/>
                                </feMerge>
                            </filter>
                        </defs>
                        
                        {/* Queue Line & Labels */}
                        <text x="50" y="75" fill="#00fff2" fontSize="12" fontFamily="monospace" opacity="0.6" letterSpacing="1">CUSTOMER QUEUE</text>
                        <path className="glow-line" d="M 0 100 L 450 100" stroke="url(#neonGlow)" strokeWidth="2" fill="none" opacity="0.5" />
                        
                        {/* Moving People Nodes */}
                        <g className="moving-person" style={{ animationDelay: '0s' }}>
                            <circle cx="0" cy="100" r="16" fill="rgba(0,255,242,0.1)" stroke="#00fff2" strokeWidth="1" filter="url(#glow)" />
                            <circle cx="0" cy="95" r="3.5" fill="#00fff2" />
                            <path d="M -8 106 C -8 101, -4 100, 0 100 C 4 100, 8 101, 8 106" fill="none" stroke="#00fff2" strokeWidth="2" strokeLinecap="round" />
                            <text x="0" y="130" fill="#00fff2" fontSize="9" fontFamily="monospace" textAnchor="middle" opacity="0.8" letterSpacing="1">CUSTOMER</text>
                        </g>
                        <g className="moving-person" style={{ animationDelay: '-4s' }}>
                            <circle cx="0" cy="100" r="16" fill="rgba(0,255,242,0.1)" stroke="#00fff2" strokeWidth="1" filter="url(#glow)" />
                            <circle cx="0" cy="95" r="3.5" fill="#00fff2" />
                            <path d="M -8 106 C -8 101, -4 100, 0 100 C 4 100, 8 101, 8 106" fill="none" stroke="#00fff2" strokeWidth="2" strokeLinecap="round" />
                            <text x="0" y="130" fill="#00fff2" fontSize="9" fontFamily="monospace" textAnchor="middle" opacity="0.8" letterSpacing="1">CUSTOMER</text>
                        </g>
                        <g className="moving-person" style={{ animationDelay: '-8s' }}>
                            <circle cx="0" cy="100" r="16" fill="rgba(0,255,242,0.1)" stroke="#00fff2" strokeWidth="1" filter="url(#glow)" />
                            <circle cx="0" cy="95" r="3.5" fill="#00fff2" />
                            <path d="M -8 106 C -8 101, -4 100, 0 100 C 4 100, 8 101, 8 106" fill="none" stroke="#00fff2" strokeWidth="2" strokeLinecap="round" />
                            <text x="0" y="130" fill="#00fff2" fontSize="9" fontFamily="monospace" textAnchor="middle" opacity="0.8" letterSpacing="1">CUSTOMER</text>
                        </g>

                        {/* Staff Counter Node */}
                        <g transform="translate(480, 75)">
                            <text x="40" y="-10" fill="#0ca39a" fontSize="12" fontFamily="monospace" textAnchor="middle" letterSpacing="1">STAFF COUNTER</text>
                            <rect width="80" height="50" rx="4" fill="rgba(12,163,154,0.1)" stroke="#0ca39a" strokeWidth="2" filter="url(#glow)" />
                            <path d="M 25 35 V 25 C 25 20 30 15 40 15 C 50 15 55 20 55 25 V 35" fill="none" stroke="#00fff2" strokeWidth="2" />
                            <circle cx="40" cy="22" r="6" fill="#00fff2" />
                        </g>
                    </svg>
                </div>

                <div className="hud-details">
                    <div className="hud-stat">
                        <label>AVG WAIT REDUCTION</label>
                        <span>-42%</span>
                    </div>
                    <div className="hud-stat">
                        <label>ACTIVE COUNTERS</label>
                        <span style={{ color: '#10b981' }}>ONLINE</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuthVisualSide;
