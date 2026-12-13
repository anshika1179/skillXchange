const mongoose = require('mongoose');
const env = require('./env');

async function connectDb() {
  const conn = await mongoose.connect(env.mongodbUri);
  console.log(`MongoDB connected: ${conn.connection.name}`);
  return conn;
}

module.exports = connectDb;
