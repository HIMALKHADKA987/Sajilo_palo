import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import './Breadcrumbs.css';

const Icons = {
    Home: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ display: 'block' }}>
            <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
        </svg>
    ),
    Chevron: () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
    )
};

const Breadcrumbs = ({ steps = [], currentStep = "" }) => {
    const navigate = useNavigate();

    return (
        <nav className="premium-breadcrumb-nav">
            <button
                className="bc-home-btn"
                onClick={() => navigate('/dashboard')}
                title="Go to Dashboard"
            >
                <Logo size={20} strokeWidth={2.5} color="white" />
                <span className="bc-home-label">Home</span>
            </button>

            <div className="bc-separator-line"></div>

            <div className="bc-list">
                <Link to="/dashboard" className="bc-link">Dashboard</Link>

                {steps.map((step, index) => (
                    <React.Fragment key={step.label || `step-${index}`}>
                        <span className="bc-chevron"><Icons.Chevron /></span>
                        {step.path ? (
                            <Link to={step.path} className="bc-link">{step.label}</Link>
                        ) : (
                            <span className="bc-label">{step.label}</span>
                        )}
                    </React.Fragment>
                ))}

                {currentStep && (
                    <>
                        <span className="bc-chevron"><Icons.Chevron /></span>
                        <span className="bc-current">{currentStep}</span>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Breadcrumbs;
