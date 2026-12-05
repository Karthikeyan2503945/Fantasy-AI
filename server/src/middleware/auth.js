import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config/env.js';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer <token>"

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  let secret;
  try {
    secret = getJwtSecret();
  } catch (err) {
    console.error('JWT configuration error:', err.message);
    return res.status(500).json({ error: 'Authentication service is not configured.' });
  }

  jwt.verify(token, secret, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}
