const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');

const signAccessToken = (payload) => {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) throw new Error('JWT_ACCESS_SECRET not set');
  return jwt.sign(payload, secret, { expiresIn: '15m' });
};

const signRefreshToken = (payload) => {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error('JWT_REFRESH_SECRET not set');
  return jwt.sign({ ...payload, jti: payload.jti || randomUUID() }, secret, { expiresIn: '30d' });
};

const verifyAccessToken = (token) => {
  const secret = process.env.JWT_ACCESS_SECRET;
  return jwt.verify(token, secret);
};

const verifyRefreshToken = (token) => {
  const secret = process.env.JWT_REFRESH_SECRET;
  return jwt.verify(token, secret);
};

const signPasswordSetupToken = (payload) => {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) throw new Error('JWT_ACCESS_SECRET not set');
  const purpose = payload?.purpose === 'password_reset' ? 'password_reset' : 'password_setup';
  return jwt.sign({ ...payload, purpose }, secret, { expiresIn: '15m' });
};

const verifyPasswordSetupToken = (token) => {
  const secret = process.env.JWT_ACCESS_SECRET;
  const payload = jwt.verify(token, secret);
  if (payload.purpose !== 'password_setup' && payload.purpose !== 'password_reset') {
    throw new Error('Invalid setup token');
  }
  return payload;
};

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  signPasswordSetupToken,
  verifyPasswordSetupToken
};
