const mongoose = require('mongoose');

const connectDB = async () => {
  if (globalThis.mongooseConn && mongoose.connection.readyState === 1) {
    return;
  }

  const dbUri = process.env.MONGODB_URI;

  try {
    const conn = await mongoose.connect(dbUri, {
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 30000,
      serverSelectionTimeoutMS: 5000,
    });

    globalThis.mongooseConn = conn;
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    throw error;
  }
};

const disconnectDB = async () => {
  await mongoose.connection.close();
};

process.on('SIGINT', disconnectDB);
process.on('SIGTERM', disconnectDB);

module.exports = { connectDB, disconnectDB };
