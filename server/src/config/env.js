const dotenv = require('dotenv');

dotenv.config();

const requiredKeys = ['MONGODB_URI', 'JWT_SECRET'];

for (const key of requiredKeys) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  unpaidSessionTtlMinutes: Number(process.env.UNPAID_SESSION_TTL_MINUTES) || 30,
  slotTimezone: process.env.SLOT_TIMEZONE || 'Asia/Kolkata',
};
