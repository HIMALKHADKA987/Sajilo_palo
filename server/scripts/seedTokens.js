// server/scripts/seedTokens.js
require('dotenv').config();
const mongoose = require('mongoose');
const Token = require('../models/Token');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/himal_fyp';
const DB_NAME = 'himal_fyp';

const testOrgs = [
  { orgId: 'bnk-003', name: 'NIC Asia Bank', depId: 'dep-101', service: 'Account Opening' },
  { orgId: 'hos-006', name: 'BPKIHS', depId: 'dep-102', service: 'OPD Checkup' },
  { orgId: 'gov-001', name: 'DAO Morang', depId: 'dep-103', service: 'Passport' }
];

async function seedTokens() {
  try {
    await mongoose.connect(MONGO_URI, { dbName: DB_NAME });
    console.log('Connected to DB');

    // Clear existing tokens
    await Token.deleteMany({});
    console.log('Cleared existing tokens');

    const tokens = [];

    testOrgs.forEach(org => {
      // Create 5 waiting tokens for each
      for (let i = 1; i <= 5; i++) {
        const tokenId = `${org.orgId.split('-')[0].toUpperCase()[0]}-${100 + i}`;
        tokens.push({
          tokenId,
          userId: new mongoose.Types.ObjectId(), // Simulated user
          name: `Test User ${i}`,
          service: org.service,
          priority: i === 1 ? 'Emergency' : 'Regular',
          orgId: org.orgId,
          orgName: org.name,
          depId: org.depId,
          status: i === 1 ? 'Next' : 'Waiting',
          counter: i === 1 ? '4' : undefined,
          calledAt: i === 1 ? new Date() : undefined,
          issuedAt: new Date(Date.now() - (i * 300000)), // Spread out the issues
          dateKey: new Date().toISOString().split('T')[0]
        });
      }
    });

    await Token.insertMany(tokens);
    console.log(`Successfully seeded ${tokens.length} demo tokens!`);
    console.log('\nToken Summary:');
    testOrgs.forEach(org => {
        console.log(` - ${org.name}: 5 Tokens (1 Calling, 4 Waiting)`);
    });

    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

seedTokens();
