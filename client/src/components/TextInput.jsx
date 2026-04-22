import React, { useState } from "react";

export default function TextInput({
  label,
  type = "text",
  name,
  value,
  onChange,
  placeholder = "",
  required = false,
  autoComplete,
  error,
  toggleVisibility = false,
}) {
  const [visible, setVisible] = useState(false);
  const inputType = type === "password" && toggleVisibility ? (visible ? "text" : "password") : type;

  return (
    <div className="input-group">
      {label ? (
        <label htmlFor={name}>
          {label}
        </label>
      ) : null}
      <div style={{ position: "relative" }}>
        <input
          id={name}
          name={name}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
        />
        {type === "password" && toggleVisibility && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            style={{
              position: "absolute",
              right: 8,
              top: "50%",
              transform: "translateY(-50%)",
              background: "transparent",
              border: "none",
              color: "var(--brand)",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            {visible ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {error ? <div className="input-error">{error}</div> : null}
    </div>
  );
}