require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/himal_fyp';

(async () => {
  try {
    const isAtlas = String(MONGO_URI).startsWith('mongodb+srv://');
    if (isAtlas) {
      await mongoose.connect(MONGO_URI);
    } else {
      await mongoose.connect(MONGO_URI, { dbName: 'himal_fyp' });
    }
    
    console.log('Connected to DB');
    const users = await User.find({}, 'email role').lean();
    console.log('Total users found:', users.length);
    console.log(users);
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
