import admin from '../config/firebase.js';

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.firebaseUser = decodedToken;
    req.firebaseUID = decodedToken.uid;
    
    // Also attach role from our DB
    const User = (await import('../models/User.js')).default;
    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    if (user) {
      req.user = user;
      req.userRole = user.role;
    }
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error.message);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

const requireRole = (role) => (req, res, next) => {
  if (req.userRole !== role) {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }
  next();
};

export { authMiddleware, requireRole };
