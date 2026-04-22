import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { isAuthenticated, restoreSession, getCurrentUser } from "../services/auth";

export default function ProtectedRoute({ children, allowedRole }) {
  const location = useLocation();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    async function run() {
      const authed = isAuthenticated();
      if (!authed) {
        if (active) setChecking(false);
        return;
      }
      const user = getCurrentUser();
      if (!user) {
        await restoreSession();
      }
      if (active) setChecking(false);
    }
    run();
    return () => {
      active = false;
    };
  }, []);

  if (checking) {
    return <div className="route-loading" aria-busy="true">Loading...</div>;
  }

  const user = getCurrentUser();

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRole && user?.role !== allowedRole) {
    // Aggressive redirection based on ACTUAL role
    let target = "/login";
    if (user?.role === "Admin" || user?.role === "SuperAdmin") target = "/admin/dashboard";
    else if (user?.role === "Staff") target = "/staff/dashboard";
    else target = "/dashboard";
    
    return <Navigate to={target} replace />;
  }

  return children;
}