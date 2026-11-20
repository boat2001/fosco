const required = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'DATABASE_URL'];

const loadEnv = () => {
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }

  if (process.env.NODE_ENV === 'production' && !process.env.CORS_ORIGINS) {
    throw new Error('CORS_ORIGINS must be set in production');
  }

  if (process.env.NODE_ENV === 'production') {
    if (!process.env.PAYSTACK_SECRET_KEY) {
      throw new Error('PAYSTACK_SECRET_KEY must be set in production');
    }

    const otpMode = String(process.env.OTP_DELIVERY_MODE || 'live').toLowerCase();
    if (otpMode === 'live') {
      const hasSmsProvider =
        (process.env.SMS_PROVIDER || 'termii') === 'twilio'
          ? Boolean(
              process.env.TWILIO_ACCOUNT_SID &&
                process.env.TWILIO_AUTH_TOKEN &&
                process.env.TWILIO_FROM_NUMBER
            )
          : Boolean(process.env.TERMII_API_KEY && process.env.TERMII_SENDER_ID);

      const hasEmailProvider =
        (process.env.EMAIL_PROVIDER || 'resend') === 'sendgrid'
          ? Boolean(process.env.SENDGRID_API_KEY && process.env.SENDGRID_FROM_EMAIL)
          : Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);

      if (!hasSmsProvider) {
        throw new Error('Live OTP mode requires valid SMS provider credentials');
      }
      if (!hasEmailProvider) {
        throw new Error('Live OTP mode requires valid email provider credentials');
      }
    }
  }

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT || 4000),
    corsOrigins: process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim())
      : ['*']
  };
};

module.exports = { loadEnv };
