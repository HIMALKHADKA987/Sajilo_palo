import React, { useState, useEffect } from 'react';
import './CreateOrgModal.css';

export default function CreateOrgModal({ isOpen, onClose, onOrgCreated, isEdit = false, initialData = null }) {
  const [formData, setFormData] = useState({
    name: '',
    type: 'Bank',
    branch: '',
    district: '',
    orgId: '',
    image: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Pre-fill form when editing
  useEffect(() => {
    if (isOpen && isEdit && initialData) {
      setFormData({
        name: initialData.name || '',
        type: initialData.type || 'Bank',
        branch: initialData.branch || '',
        district: initialData.district || '',
        orgId: initialData.orgId || '',
        image: initialData.image || ''
      });
    } else if (isOpen && !isEdit) {
      // Reset form for fresh create
      setFormData({ name: '', type: 'Bank', branch: '', district: '', orgId: '', image: '' });
    }
  }, [isOpen, isEdit, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = sessionStorage.getItem("authToken") || localStorage.getItem("authToken");
      const VITE_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      
      const url = isEdit 
        ? `${VITE_API_URL}/api/admin/organizations/${initialData._id}` 
        : `${VITE_API_URL}/api/admin/organizations`;
        
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        const result = await res.json();
        onOrgCreated(result);
        onClose();
        if (!isEdit) setFormData({ name: '', type: 'Bank', branch: '', district: '', orgId: '', image: '' });
      } else {
        const data = await res.json();
        setError(data.error || `Failed to ${isEdit ? 'update' : 'create'} organization`);
      }
    } catch (err) {
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content admin-modal glass">
        <div className="modal-header">
          <h2>{isEdit ? 'Edit Organization' : 'Add New Organization'}</h2>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="admin-form">
          {error && <div className="form-error">{error}</div>}
          
          <div className="form-grid">
            <div className="form-group">
              <label>Organization Name</label>
              <input 
                type="text" 
                placeholder="e.g. Nabil Bank" 
                required 
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div className="form-group">
              <label>Organization Type</label>
              <select 
                value={formData.type}
                onChange={(e) => setFormData({...formData, type: e.target.value})}
              >
                <option value="Bank">Bank</option>
                <option value="Hospital">Hospital</option>
                <option value="Govt Office">Govt Office</option>
              </select>
            </div>

            <div className="form-group">
              <label>Unique ID (Slug)</label>
              <input 
                type="text" 
                placeholder="e.g. nabil-ktm" 
                required 
                disabled={isEdit} // Don't allow changing ID after creation to prevent routing breaks
                value={formData.orgId}
                onChange={(e) => setFormData({...formData, orgId: e.target.value})}
              />
              {isEdit && <small style={{opacity: 0.6}}>ID cannot be changed</small>}
            </div>

            <div className="form-group">
              <label>Branch Name</label>
              <input 
                type="text" 
                placeholder="e.g. Teendhara" 
                required 
                value={formData.branch}
                onChange={(e) => setFormData({...formData, branch: e.target.value})}
              />
            </div>

            <div className="form-group">
              <label>District</label>
              <input 
                type="text" 
                placeholder="e.g. Kathmandu" 
                required 
                value={formData.district}
                onChange={(e) => setFormData({...formData, district: e.target.value})}
              />
            </div>

            <div className="form-group">
              <label>Logo URL (Optional)</label>
              <input 
                type="text" 
                placeholder="https://..." 
                value={formData.image}
                onChange={(e) => setFormData({...formData, image: e.target.value})}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-save" disabled={loading}>
              {loading ? 'Processing...' : (isEdit ? 'Save Changes' : 'Register Organization')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
