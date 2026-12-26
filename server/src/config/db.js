const mongoose = require('mongoose');
const env = require('./env');

let connectionPromise;

async function connectDb() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongodbUri)
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.name}`);
        return conn;
      })
      .catch((err) => {
        connectionPromise = null;
        throw err;
      });
  }

  return connectionPromise;
}

module.exports = connectDb;