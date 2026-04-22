require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcrypt');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/himal_fyp';

(async () => {
  try {
    await mongoose.connect(MONGO_URI, { dbName: 'himal_fyp' });
    console.log('Connected to DB');
    const user = await User.findOne({ email: 'admin@sajilopalo.com' });
    console.log('User found:', !!user);
    if (!user) {
      console.log('User not found. Printing all users:');
      const all = await User.find({}).lean();
      console.log(all);
    } else {
      console.log('Hash exists:', !!user.passwordHash);
      const ok = await bcrypt.compare('SecurePassword123!', user.passwordHash);
      console.log('Password match:', ok);
    }
    process.exit(0);
  } catch (e) {
    console.error('Error during test:', e);
    process.exit(1);
  }
})();
