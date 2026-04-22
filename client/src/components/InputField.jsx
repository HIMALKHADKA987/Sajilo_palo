import React from "react";

export default function InputField({
  label,
  type = "text",
  name,
  value,
  onChange,
  placeholder = "",
  required = false,
  autoComplete,
  error,
  leftIcon,
  rightSlot,
  disabled = false,
}) {
  return (
    <div className="input-field">
      {label ? (
        <label className="input-label" htmlFor={name}>
          {label}
        </label>
      ) : null}
      <div className="input-wrapper">
        {leftIcon ? <span className="input-icon" aria-hidden="true">{leftIcon}</span> : null}
        <input
          id={name}
          name={name}
          className="input-control"
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          disabled={disabled}
        />
        {rightSlot ? <div className="input-right">{rightSlot}</div> : null}
      </div>
      {error ? (
        <div className="input-error" role="alert">{error}</div>
      ) : null}
    </div>
  );
}