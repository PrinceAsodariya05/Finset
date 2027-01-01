const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  if (isConnected) {
    return;
  }

  const dbUri = process.env.MONGODB_URI || 'mongodb+srv://asodariyaprince05_db_user:SwTz7Bf6K50nleHr@cluster0.vduhhbi.mongodb.net/finset?retryWrites=true&w=majority';

  try {
    const db = await mongoose.connect(dbUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    isConnected = db.connections[0].readyState === 1;
    console.log(`MongoDB Connected: ${db.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    // Don't exit process in serverless/production reload environments, allow re-try
  }
};

module.exports = { connectDB };
