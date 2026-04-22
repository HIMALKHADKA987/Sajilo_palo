import React from "react";

export default function AuthButton({ variant = "primary", loading = false, children, className = "", ...props }) {
  const classes = `auth-btn ${variant === "primary" ? "auth-btn-primary" : "auth-btn-outline"}${className ? " " + className : ""}`;
  return (
    <button className={classes} disabled={loading || props.disabled} {...props}>
      {loading ? <span className="spinner" style={{ marginRight: 8 }} /> : null}
      {children}
    </button>
  );
}