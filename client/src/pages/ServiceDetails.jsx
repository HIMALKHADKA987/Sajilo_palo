import { useNavigate, useParams } from "react-router-dom";
import organizations from "../data/organizations";
import "../styles/services.css";

export default function ServiceDetails(){
  const { id } = useParams();
  const navigate = useNavigate();
  const org = organizations.find(o=>o.id===id);
  if(!org){
    return (
      <div className="services-shell">
        <header className="services-header">
          <div className="welcome-row">
            <h1 className="welcome-title">Service not found</h1>
            <button className="chip" onClick={()=>navigate(-1)}>Back</button>
          </div>
        </header>
        <section className="org-list"><div className="empty">No details available.</div></section>
      </div>
    );
  }
  return (
    <div className="services-shell" role="main">
      <header className="services-header">
        <div className="welcome-row">
          <h1 className="welcome-title">{org.name} — {org.branch}</h1>
          <button className="chip" onClick={()=>navigate(-1)}>Back</button>
        </div>
      </header>
      <section className="org-list">
        <div className="org-card">
          <div className="org-top">
            <div className="org-info">
              <h3 className="org-name">{org.name}</h3>
              <p className="org-branch">{org.branch} • {org.type}</p>
            </div>
            <div className={`wait-badge ${org.wait.level.toLowerCase()}`}>
              <span className="wait-label">{org.wait.label}</span>
              <span className="wait-time">{org.wait.time}</span>
            </div>
          </div>
          <div className="org-stats">
            <div className="stat"><span className="stat-text">Distance: {org.stats.distanceKm} km</span></div>
            <div className="stat"><span className="stat-text">Capacity: {org.stats.capacity}</span></div>
            <div className="stat"><span className="stat-text">Closes: {org.stats.closesAt}</span></div>
          </div>
          <button className="org-cta" onClick={()=>alert("Token flow coming soon")}>Get Token</button>
        </div>
      </section>
    </div>
  );
}