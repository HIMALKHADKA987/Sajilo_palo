import React, { useEffect, useState } from "react";
import AuthButton from "./AuthButton";
import googleLogo from "../assets/google.svg";
const API_URL = import.meta.env.VITE_API_URL;

export default function SocialLoginGroup() {
  const [available, setAvailable] = useState({ google: true });
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_URL}/api/oauth/config`);
        const data = await res.json();
        if (data && data.providers) {
          setAvailable({ google: !!data.providers.google });
        }
      } catch (e) {
        // ignore; keep defaults
      }
    }
    load();
  }, []);
  const handleClick = (provider) => {
    const redirect = `${window.location.origin}/oauth/callback`;
    let startUrl;
    if (available.google) {
      startUrl = `${API_URL}/api/oauth/google/start?redirect=${encodeURIComponent(redirect)}`;
    } else {
      startUrl = `${API_URL}/api/oauth/demo-login?redirect=${encodeURIComponent(redirect)}`;
    }
    window.location.href = startUrl;
  };
  return (
    <div className="social-grid">
      <AuthButton variant="outline" className="social-btn w-100 pill" onClick={() => handleClick("Google")}>
        <img src={googleLogo} alt="Google" className="brand-icon" />
        <span>Continue with Google</span>
      </AuthButton>
    </div>
  );
}