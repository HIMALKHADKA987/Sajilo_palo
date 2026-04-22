import React, { useState } from 'react';
import './RatingModal.css';
import { CheckCircle, Star, X, MessageSquare, Send } from 'lucide-react';

const RatingModal = ({ token, onClose, onSubmit }) => {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) return;
    setIsSubmitting(true);
    try {
      const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const response = await fetch(`${API_HOST}/api/tokens/${token._id}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('authToken')}`
        },
        body: JSON.stringify({ rating, feedback })
      });

      if (response.ok) {
        setIsSuccess(true);
        setTimeout(() => {
          onSubmit();
          onClose();
        }, 2000);
      }
    } catch (err) {
      console.error('Failed to submit rating', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rating-modal-overlay">
      <div className="rating-modal-content animate-zoom-in">
        {!isSuccess ? (
          <>
            <button className="modal-close-btn" onClick={onClose}><X size={20} /></button>
            <div className="rating-header">
              <div className="success-icon-box">
                <CheckCircle size={40} className="text-emerald" />
              </div>
              <h2>Service Completed!</h2>
              <p>How was your experience at <strong>{token.depName || 'Department'}</strong>?</p>
            </div>

            <div className="star-rating-container">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  className={`star-btn ${star <= (hover || rating) ? 'active' : ''}`}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHover(star)}
                  onMouseLeave={() => setHover(0)}
                >
                  <Star size={36} fill={star <= (hover || rating) ? "currentColor" : "none"} />
                </button>
              ))}
              <div className="rating-label">
                {rating === 1 && "Poor"}
                {rating === 2 && "Fair"}
                {rating === 3 && "Good"}
                {rating === 4 && "Great"}
                {rating === 5 && "Excellent!"}
              </div>
            </div>

            <div className="feedback-input-container">
              <div className="input-label">
                <MessageSquare size={16} />
                <span>Any additional feedback? (Optional)</span>
              </div>
              <textarea
                placeholder="Tell us what went well or how we can improve..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                maxLength={500}
              />
            </div>

            <div className="rating-actions">
              <button className="btn-skip" onClick={onClose} disabled={isSubmitting}>Skip</button>
              <button 
                className="btn-submit-rating" 
                onClick={handleSubmit} 
                disabled={rating === 0 || isSubmitting}
              >
                {isSubmitting ? "Submitting..." : (
                  <>
                    <span>Submit Review</span>
                    <Send size={18} />
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="rating-success-state">
            <div className="lottie-check-wrap">
              <CheckCircle size={64} className="success-pulse" />
            </div>
            <h3>Thank You!</h3>
            <p>Your feedback helps us improve our service.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RatingModal;
