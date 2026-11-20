const DEFAULT_TIMEOUT_MS = Number(process.env.OTP_PROVIDER_TIMEOUT_MS || 12000);

const getDeliveryMode = () => {
  const explicit = String(process.env.OTP_DELIVERY_MODE || '').toLowerCase();
  if (explicit === 'live' || explicit === 'log') return explicit;
  return process.env.NODE_ENV === 'production' ? 'live' : 'log';
};

const buildOtpMessage = ({ code, ttlMinutes }) =>
  `Your Howfar verification code is ${code}. It expires in ${ttlMinutes} minutes.`;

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

const requestJson = async ({ url, method = 'POST', headers = {}, body }) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method,
      headers,
      body,
      signal: controller.signal
    });
    const payload = await toJsonSafe(response);

    if (!response.ok) {
      const error = new Error(payload?.message || 'OTP provider request failed');
      error.status = 502;
      error.details = payload;
      throw error;
    }

    return { response, payload };
  } catch (error) {
    if (error.name === 'AbortError') {
      const timeoutError = new Error('OTP provider timeout');
      timeoutError.status = 504;
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

const sendSmsViaTermii = async ({ destination, message }) => {
  const apiKey = process.env.TERMII_API_KEY;
  const senderId = process.env.TERMII_SENDER_ID;
  if (!apiKey || !senderId) {
    const error = new Error('TERMII_API_KEY and TERMII_SENDER_ID must be configured');
    error.status = 500;
    throw error;
  }

  const { payload } = await requestJson({
    url: process.env.TERMII_BASE_URL || 'https://api.ng.termii.com/api/sms/send',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to: destination,
      from: senderId,
      sms: message,
      type: 'plain',
      channel: process.env.TERMII_CHANNEL || 'generic',
      api_key: apiKey
    })
  });

  return { provider: 'termii', messageId: payload?.message_id || payload?.code || null };
};

const sendSmsViaTwilio = async ({ destination, message }) => {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !from) {
    const error = new Error('TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM_NUMBER are required');
    error.status = 500;
    throw error;
  }

  const form = new URLSearchParams({
    To: destination,
    From: from,
    Body: message
  });

  const { payload } = await requestJson({
    url: `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: form.toString()
  });

  return { provider: 'twilio', messageId: payload?.sid || null };
};

const sendEmailViaResend = async ({ destination, subject, text }) => {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || process.env.OTP_FROM_EMAIL;
  if (!apiKey || !from) {
    const error = new Error('RESEND_API_KEY and RESEND_FROM_EMAIL (or OTP_FROM_EMAIL) are required');
    error.status = 500;
    throw error;
  }

  const { payload } = await requestJson({
    url: process.env.RESEND_BASE_URL || 'https://api.resend.com/emails',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [destination],
      subject,
      text
    })
  });

  return { provider: 'resend', messageId: payload?.id || null };
};

const sendEmailViaSendgrid = async ({ destination, subject, text }) => {
  const apiKey = process.env.SENDGRID_API_KEY;
  const from = process.env.SENDGRID_FROM_EMAIL || process.env.OTP_FROM_EMAIL;
  if (!apiKey || !from) {
    const error = new Error('SENDGRID_API_KEY and SENDGRID_FROM_EMAIL (or OTP_FROM_EMAIL) are required');
    error.status = 500;
    throw error;
  }

  const { response } = await requestJson({
    url: process.env.SENDGRID_BASE_URL || 'https://api.sendgrid.com/v3/mail/send',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: destination }] }],
      from: { email: from },
      subject,
      content: [{ type: 'text/plain', value: text }]
    })
  });

  return {
    provider: 'sendgrid',
    messageId: response.headers.get('x-message-id') || null
  };
};

const sendOtpCode = async ({ channel, destination, code, ttlMinutes = 10 }) => {
  if (!destination || !channel) {
    const error = new Error('OTP delivery requires channel and destination');
    error.status = 400;
    throw error;
  }

  const mode = getDeliveryMode();
  const text = buildOtpMessage({ code, ttlMinutes });
  const dispatchedAt = new Date().toISOString();

  if (mode === 'log') {
    if (process.env.NODE_ENV !== 'test') {
      console.info(`[OTP:${channel}] ${destination} -> ${text}`);
    }
    return {
      mode,
      channel,
      provider: 'console',
      messageId: null,
      dispatchedAt
    };
  }

  if (channel === 'sms') {
    const provider = String(process.env.SMS_PROVIDER || 'termii').toLowerCase();
    const delivery =
      provider === 'twilio'
        ? await sendSmsViaTwilio({ destination, message: text })
        : await sendSmsViaTermii({ destination, message: text });
    return { mode, channel, dispatchedAt, ...delivery };
  }

  if (channel === 'email') {
    const provider = String(process.env.EMAIL_PROVIDER || 'resend').toLowerCase();
    const subject = 'Your Howfar verification code';
    const delivery =
      provider === 'sendgrid'
        ? await sendEmailViaSendgrid({ destination, subject, text })
        : await sendEmailViaResend({ destination, subject, text });
    return { mode, channel, dispatchedAt, ...delivery };
  }

  const error = new Error(`Unsupported OTP channel: ${channel}`);
  error.status = 400;
  throw error;
};

module.exports = { sendOtpCode };
