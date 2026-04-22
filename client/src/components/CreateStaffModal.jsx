import React, { useState } from 'react';
import useOrganizations from '../hooks/useOrganizations';
import departments from '../data/departments';
import '../styles/Modal.css';

export default function CreateStaffModal({ isOpen, onClose, onStaffCreated }) {
  const { organizations, loading: orgsLoading } = useOrganizations();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedOrg, setSelectedOrg] = useState('');
  const [selectedDep, setSelectedDep] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Derive department list based on selected organization type
  const orgType = organizations.find(o => o.id === selectedOrg)?.type || '';
  const availableDepts = departments[orgType] || [];

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const token = sessionStorage.getItem('authToken') || localStorage.getItem('authToken');
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
      const response = await fetch(`${API_URL}/api/admin/staff`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          email,
          password,
          orgId: selectedOrg,
          depId: selectedDep
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create staff account');
      }

      setSuccess(true);
      if (onStaffCreated) onStaffCreated(); // DISPATCH REFRESH

      setTimeout(() => {
        onClose();
        setSuccess(false);
        setName('');
        setEmail('');
        setPassword('');
        setSelectedOrg('');
        setSelectedDep('');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content glass-effect" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <h2>Register New Staff</h2>
        <p className="modal-subtitle">Create an official staff account for a specific branch.</p>

        {success ? (
          <div className="success-banner">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            Staff Account Created Successfully!
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="modal-form">
            <div className="form-group">
              <label>Full Name</label>
              <input 
                type="text" 
                placeholder="Staff Member Name" 
                className="modal-input" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required 
              />
            </div>
            
            <div className="form-group">
              <label>Staff Email</label>
              <input 
                type="email" 
                placeholder="staff@domain.com" 
                className="modal-input" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
            </div>

            <div className="form-group">
              <label>Temporary Password</label>
              <input 
                type="password" 
                placeholder="Secure Password" 
                className="modal-input" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
                minLength={8}
              />
            </div>

            <div className="form-group">
              <label>Branch / Organization</label>
              <select 
                className="modal-input"
                value={selectedOrg}
                onChange={(e) => {
                  setSelectedOrg(e.target.value);
                  setSelectedDep(''); // Reset dep on org change
                }}
                required
              >
                <option value="">{orgsLoading ? 'Loading Branches...' : 'Select Branch'}</option>
                {!orgsLoading && organizations.map(org => (
                  <option key={org.id} value={org.id}>{org.name} ({org.branch})</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Primary Department</label>
              <select 
                className="modal-input"
                value={selectedDep}
                onChange={(e) => setSelectedDep(e.target.value)}
                required
                disabled={!selectedOrg}
              >
                <option value="">{!selectedOrg ? 'Select organization first' : 'Select Department'}</option>
                {availableDepts.map(dep => (
                  <option key={dep.id} value={dep.id}>{dep.name}</option>
                ))}
              </select>
            </div>

            {error && <div className="error-banner">{error}</div>}

            <button type="submit" className="modal-submit-btn" disabled={loading}>
              {loading ? 'Registering...' : 'Create Staff Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
