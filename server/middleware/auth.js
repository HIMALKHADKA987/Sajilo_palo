const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

/**
 * Basic authentication middleware to verify JWT
 */
const authMiddleware = (req, res, next) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
};

/**
 * Authorization middleware to restrict routes to Staff or Admin members
 */
const staffOnly = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (req.user.role !== 'Staff' && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Access denied: Staff specialized credentials required' });
  }
  next();
};

/**
 * Authorization middleware to restrict routes to Admin members only
 */
const adminOnly = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Access denied: Administrator privileges required' });
  }
  next();
};

module.exports = { authMiddleware, staffOnly, adminOnly };
