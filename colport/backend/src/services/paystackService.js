const crypto = require('crypto');

const DEFAULT_BASE_URL = 'https://api.paystack.co';
const DEFAULT_TIMEOUT_MS = Number(process.env.PAYSTACK_REQUEST_TIMEOUT_MS || 15000);

const getBaseUrl = () => process.env.PAYSTACK_BASE_URL || DEFAULT_BASE_URL;

const getSecretKey = () => {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    const error = new Error('PAYSTACK_SECRET_KEY not configured');
    error.status = 500;
    throw error;
  }
  return secret;
};

const toJsonSafe = async (response) => {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch (error) {
      return null;
    }
  }

  try {
    const text = await response.text();
    return text ? { message: text } : null;
  } catch (error) {
    return null;
  }
};

const requestPaystack = async ({ method = 'GET', path, body }) => {
  const secretKey = getSecretKey();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(`${getBaseUrl()}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json'
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });

    const payload = await toJsonSafe(response);
    if (!response.ok) {
      const error = new Error(payload?.message || 'Paystack request failed');
      error.status = 502;
      error.details = payload;
      throw error;
    }

    return payload;
  } catch (error) {
    if (error.name === 'AbortError') {
      const timeoutError = new Error('Paystack request timeout');
      timeoutError.status = 504;
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

const initializePaystackTransaction = async ({
  email,
  amountKobo,
  reference,
  channels = ['card', 'bank', 'mobile_money'],
  metadata = {},
  currency = process.env.PAYSTACK_CURRENCY || 'GHS',
  callbackUrl
}) => {
  if (!email) {
    const error = new Error('Paystack initialization requires email');
    error.status = 400;
    throw error;
  }
  if (!Number.isFinite(Number(amountKobo)) || Number(amountKobo) <= 0) {
    const error = new Error('Paystack initialization requires a valid amount');
    error.status = 400;
    throw error;
  }

  const payload = {
    email,
    amount: Math.round(Number(amountKobo)),
    reference,
    channels,
    metadata,
    currency
  };

  const effectiveCallback = callbackUrl || process.env.PAYSTACK_CALLBACK_URL;
  if (effectiveCallback) payload.callback_url = effectiveCallback;

  const response = await requestPaystack({
    method: 'POST',
    path: '/transaction/initialize',
    body: payload
  });

  return response?.data || response;
};

const verifyPaystackTransaction = async (reference) => {
  if (!reference) {
    const error = new Error('Paystack verification requires reference');
    error.status = 400;
    throw error;
  }

  const response = await requestPaystack({
    path: `/transaction/verify/${encodeURIComponent(reference)}`
  });

  return response?.data || response;
};

const verifyPaystackWebhookSignature = ({ rawBody, signature }) => {
  const secret = process.env.PAYSTACK_WEBHOOK_SECRET || process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !signature || !rawBody) return false;

  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody));
  const expected = crypto.createHmac('sha512', secret).update(payload).digest('hex');
  return expected === signature;
};

module.exports = {
  initializePaystackTransaction,
  verifyPaystackTransaction,
  verifyPaystackWebhookSignature
};
