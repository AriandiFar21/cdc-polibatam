const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Akses ditolak. Token tidak ditemukan.'
    });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'cdc_polibatam_jwt_secret_2026', (err, decoded) => {
    if (err) {
      return res.status(401).json({
        success: false,
        message: 'Token tidak valid atau sudah kedaluwarsa.'
      });
    }
    req.user = decoded;
    next();
  });
};

module.exports = verifyToken;