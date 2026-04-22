import React, { useState, useRef } from 'react';
import './DocumentUpload.css';

export default function DocumentUpload({ onSelect, files = [], suggestions = [] }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onSelect(file);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) onSelect(file);
  };

  const getFileIcon = (type) => {
    if (type?.includes('pdf')) return '📄';
    if (type?.includes('image')) return '🖼️';
    return '📎';
  };

  return (
    <div className="premium-upload-container">
      {suggestions.length > 0 && (
        <div className="upload-suggestions">
          <span className="suggestion-label">Recommended Docs:</span>
          <div className="suggestion-pills">
            {suggestions.map((s, i) => (
              <span key={i} className="suggestion-pill">{s}</span>
            ))}
          </div>
        </div>
      )}

      <div 
        className={`upload-dropzone ${isDragging ? 'dragging' : ''} ${files.length > 0 ? 'has-files' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current.click()}
      >
        <input 
          type="file" 
          ref={fileInputRef}
          onChange={handleFileSelect}
          style={{ display: 'none' }}
          accept="image/*,.pdf"
        />
        
        <div className="dropzone-content">
          <div className="upload-icon-wrapper">
             <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
             </svg>
          </div>
          <h3>{isDragging ? "Drop to Upload" : "Tap or Drag to Upload"}</h3>
          <p>Support JPG, PNG, PDF (Max 5MB)</p>
        </div>
      </div>

      {files.length > 0 && (
        <div className="file-preview-list">
          {files.map((file, index) => (
            <div key={file.fileName || `file-${index}`} className="file-preview-card">
              <div className="file-icon">{getFileIcon(file.fileType)}</div>
              <div className="file-info">
                <span className="file-name">{file.fileName}</span>
                <span className="file-status">Ready to Submit</span>
              </div>
              <div className="file-preview-action">
                <a href={file.url} target="_blank" rel="noreferrer">View</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}