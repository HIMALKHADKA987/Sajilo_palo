import React from 'react';

/**
 * Reusable Logo component for Sajilo Pālo.
 * Renders the standardized "stack of diamonds" SVG.
 * 
 * @param {Object} props
 * @param {string|number} props.size - Size of the logo (width and height)
 * @param {string} props.className - Additional CSS classes
 * @param {string} props.color - SVG stroke color (default: 'currentColor')
 * @param {string|number} props.strokeWidth - SVG stroke width (default: 2.5)
 */
const Logo = ({ size = 32, className = "", color = "currentColor", strokeWidth = 2.5 }) => {
  return (
    <div 
      className={`logo-container ${className}`} 
      style={{ 
        display: 'inline-flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        width: size,
        height: size
      }}
    >
      <svg 
        width="100%" 
        height="100%" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke={color} 
        strokeWidth={strokeWidth} 
        strokeLinecap="round" 
        strokeLinejoin="round"
      >
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 12l10 5 10-5M2 17l10 5 10-5"></path>
      </svg>
    </div>
  );
};

export default Logo;
