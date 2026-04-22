import React, { useState } from "react";
import InputField from "./InputField";

export default function PasswordField({
  label = "Password",
  name = "password",
  value,
  onChange,
  placeholder = "Enter your password",
  required = true,
  autoComplete = "current-password",
  error,
  disabled = false,
}) {
  const [visible, setVisible] = useState(false);
  const toggleBtn = (
    <button
      type="button"
      className="password-toggle"
      onClick={() => setVisible((v) => !v)}
      aria-label={visible ? "Hide password" : "Show password"}
    >
      {visible ? "Hide" : "Show"}
    </button>
  );

  return (
    <InputField
      label={label}
      type={visible ? "text" : "password"}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      autoComplete={autoComplete}
      error={error}
      rightSlot={toggleBtn}
      disabled={disabled}
    />
  );
}