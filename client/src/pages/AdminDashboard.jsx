import React, { useState, useEffect, useCallback } from 'react';
import '../styles/AdminDashboard.css';
import CreateStaffModal from '../components/CreateStaffModal';
import CreateOrgModal from '../components/CreateOrgModal';
import ConfirmModal from '../components/ConfirmModal';
import { logout } from '../services/auth';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { 
  LayoutDashboard, 
  Building2, 
  Users, 
  LogOut, 
  Plus, 
  Pencil, 
  Trash2 
} from 'lucide-react';

const Icons = {
  Overview: () => <LayoutDashboard size={20} />,
  Buildings: () => <Building2 size={20} />,
  Users: () => <Users size={20} />,
  LogOut: () => <LogOut size={20} />,
  Plus: () => <Plus size={18} strokeWidth={3} />,
  Edit: () => <Pencil size={16} />,
  Trash: () => <Trash2 size={16} />
};

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [orgs, setOrgs] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isStaffModalOpen, setStaffModalOpen] = useState(false);
  const [isOrgModalOpen, setOrgModalOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState(null);
  const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);
  const [orgToDelete, setOrgToDelete] = useState(null);
  
  const navigate = useNavigate();
  const token = sessionStorage.getItem("authToken") || localStorage.getItem("authToken");
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

  const fetchData = useCallback(async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const statsRes = await fetch(`${API_URL}/api/admin/dashboard-stats`, { headers });
      if (statsRes.ok) setStats(await statsRes.json());

      const orgsRes = await fetch(`${API_URL}/api/admin/organizations`, { headers });
      if (orgsRes.ok) setOrgs(await orgsRes.json());

      const staffRes = await fetch(`${API_URL}/api/admin/staff`, { headers });
      if (staffRes.ok) setStaff(await staffRes.json());

    } catch (e) {
      console.error("Admin data fetch error", e);
    } finally {
      setLoading(false);
    }
  }, [API_URL, token]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleEditOrg = (org) => {
    setEditingOrg(org);
    setOrgModalOpen(true);
  };

  const handleDeleteClick = (org) => {
    setOrgToDelete(org);
    setDeleteModalOpen(true);
  };

  const confirmDeleteOrg = async () => {
    if (!orgToDelete) return;

    try {
      const res = await fetch(`${API_URL}/api/admin/organizations/${orgToDelete._id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        setDeleteModalOpen(false);
        fetchData(); 
      } else {
        alert('Failed to delete organization');
      }
    } catch (err) {
      alert('Connection error');
    }
  };

  if (loading) return <div className="admin-loading">Initializing Command Center...</div>;

  return (
    <div className="admin-theme-wrapper">
      <div className="admin-layout">
        {/* Simplified Sidebar */}
        <aside className="admin-sidebar">
          <div className="admin-brand">
            <Logo size={40} color="var(--admin-primary)" strokeWidth={3} />
            <div>
              <h2>Sajilo Pālo</h2>
              <span>Master Admin</span>
            </div>
          </div>

          <nav className="admin-nav">
            <button 
              className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <Icons.Overview /> Overview
            </button>
            <button 
              className={`nav-item ${activeTab === 'organizations' ? 'active' : ''}`}
              onClick={() => setActiveTab('organizations')}
            >
              <Icons.Buildings /> Organizations
            </button>
            <button 
              className={`nav-item ${activeTab === 'staff' ? 'active' : ''}`}
              onClick={() => setActiveTab('staff')}
            >
              <Icons.Users /> Staff Directory
            </button>
          </nav>

          <div className="admin-sidebar-footer">
            <button className="logout-btn" onClick={handleLogout}><Icons.LogOut /> Logout</button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="admin-main">
          <header className="admin-header">
            <h1>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</h1>
            <div className="header-actions">
               {activeTab === 'organizations' && (
                 <button className="primary-action-btn" onClick={() => { setEditingOrg(null); setOrgModalOpen(true); }}>
                   <Icons.Plus /> Add Organization
                 </button>
               )}
               {activeTab === 'staff' && (
                 <button className="primary-action-btn" onClick={() => setStaffModalOpen(true)}>
                   <Icons.Plus /> Create Staff
                 </button>
               )}
               <div className="admin-user-badge">Admin</div>
            </div>
          </header>

          <div className="admin-content">
            {activeTab === 'overview' && (
              <div className="overview-tab fade-in">
                <div className="stats-grid">
                  <div className="stat-card gold">
                    <label>Total Organizations</label>
                    <h2>{orgs.length}</h2>
                    <p className="sub">Active Partners</p>
                  </div>
                  <div className="stat-card teal">
                    <label>Total Staff</label>
                    <h2>{staff.length}</h2>
                    <p className="sub">Service Personnel</p>
                  </div>
                  <div className="stat-card purple">
                    <label>Tokens Generated</label>
                    <h2>{stats?.totalTokensToday || 0}</h2>
                    <p className="sub">Volume Today</p>
                  </div>
                  <div className="stat-card cyan">
                    <label>AI Confidence</label>
                    <h2>{(stats?.aiAccuracy || 94).toFixed(1)}%</h2>
                    <p className="sub">Prediction Accuracy</p>
                  </div>
                </div>

                <div className="charts-row">
                  <div className="chart-card glass">
                    <h3>System Load Pulse</h3>
                    <div className="bar-chart-minimal">
                       {(stats?.tokenVolumeByHour || [5, 10, 15, 30, 45, 60, 50, 40, 30, 20]).map((v, i) => (
                         <div key={i} className="bar-wrapper">
                            <div className="bar-fill" style={{ height: `${v}%` }}></div>
                         </div>
                       ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'organizations' && (
              <div className="management-tab fade-in">
                <div className="table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Organization Name</th>
                        <th>Type</th>
                        <th>Branch</th>
                        <th>Location</th>
                        <th>Created</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orgs.map(org => (
                        <tr key={org._id}>
                          <td><strong>{org.name}</strong></td>
                          <td><span className={`tag ${org.type.toLowerCase()}`}>{org.type}</span></td>
                          <td>{org.branch}</td>
                          <td>{org.district}</td>
                          <td>{new Date(org.createdAt).toLocaleDateString()}</td>
                          <td>
                            <div className="row-actions">
                              <button className="action-btn edit" onClick={() => handleEditOrg(org)} title="Edit">
                                <Icons.Edit />
                              </button>
                              <button className="action-btn delete" onClick={() => handleDeleteClick(org)} title="Remove">
                                <Icons.Trash />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'staff' && (
              <div className="management-tab fade-in">
                <div className="table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Organization ID</th>
                        <th>Department</th>
                        <th>Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {staff.map(s => (
                        <tr key={s._id}>
                          <td><strong>{s.name}</strong></td>
                          <td>{s.email}</td>
                          <td><code>{s.orgId}</code></td>
                          <td>{s.depId}</td>
                          <td>{new Date(s.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </main>

        <CreateStaffModal 
          isOpen={isStaffModalOpen} 
          onClose={() => setStaffModalOpen(false)} 
          onStaffCreated={fetchData} 
        />
        <CreateOrgModal 
          isOpen={isOrgModalOpen} 
          onClose={() => { setOrgModalOpen(false); setEditingOrg(null); }} 
          onOrgCreated={fetchData}
          isEdit={!!editingOrg}
          initialData={editingOrg}
        />

        <ConfirmModal 
          isOpen={isDeleteModalOpen}
          title="Delete Organization"
          message={`Are you absolutely sure you want to delete ${orgToDelete?.name}? This will also delete all associated tokens and history. This action cannot be undone.`}
          onConfirm={confirmDeleteOrg}
          onCancel={() => setDeleteModalOpen(false)}
          type="danger"
        />
      </div>
    </div>
  );
}
