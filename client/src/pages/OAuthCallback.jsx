import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { setToken, restoreSession } from "../services/auth";

export default function OAuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get("token");
    const err = params.get("error");
    async function run() {
      if (err) {
        setError(err);
        return;
      }
      if (token) {
        setToken(token);
        await restoreSession();
        navigate("/dashboard", { replace: true });
      } else {
        setError("Missing token");
      }
    }
    run();
  }, [location.search, navigate]);

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <h2>Signing you in...</h2>
        {error ? (
          <div className="error-banner" role="alert">{error}</div>
        ) : (
          <p>Please wait.</p>
        )}
      </div>
    </div>
  );
}