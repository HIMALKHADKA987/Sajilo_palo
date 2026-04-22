// server/scripts/seedAdmin.js
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/himal_fyp';

// Super Admin details
const adminName = "Super Admin";
const adminEmail = "admin@sajilopalo.com";
const adminPassword = "SecurePassword123!"; // Change this on first login!

async function seedAdmin() {
  try {
    console.log('Connecting to MongoDB database...');
    await mongoose.connect(MONGO_URI, { dbName: 'himal_fyp' });
    console.log('MongoDB connected.');

    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      console.log(`Admin user already exists with email: ${adminEmail}`);
    } else {
      console.log('Creating initial Super Admin account...');
      const passwordHash = await bcrypt.hash(adminPassword, 10);
      
      const admin = await User.create({
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: 'Admin',
        isVerified: true
      });

      console.log('====================================');
      console.log('✅ HUGE SUCCESS: Super Admin created!');
      console.log('Email:', adminEmail);
      console.log('Password:', adminPassword);
      console.log('IMPORTANT: Please change this password immediately after logging in.');
      console.log('====================================');
    }

    // Process finished, exit
    process.exit(0);
  } catch (error) {
    console.error('Failed to create super admin:', error);
    process.exit(1);
  }
}

seedAdmin();
