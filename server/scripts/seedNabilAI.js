require('dotenv').config();
const mongoose = require('mongoose');
const Token = require('../models/Token');

async function seedHistory() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to MongoDB for seeding...");

        const orgId = "69d8f2d2724f113bfb70fe35"; // Nabil Bank Itahari
        const depId = "dep-b-001"; // Customer Support
        const serviceName = "Account Opening";
        
        // Clear existing data for this service to ensure clean prediction
        await Token.deleteMany({ orgId, service: serviceName });

        const history = [];
        const now = new Date();
        
        // Generate 30 historical tokens with realistic random wait times
        for (let i = 0; i < 30; i++) {
            const calledAt = new Date(now.getTime() - (i * 3600000)); // Every hour
            const mins = 6 + Math.random() * 8; // 6-14 minutes
            const completedAt = new Date(calledAt.getTime() + mins * 60000);

            history.push({
                tokenId: `NBL-${1000 + i}`,
                name: `Test User ${i}`,
                service: serviceName,
                priority: 'Regular',
                status: 'Complete',
                orgId,
                depId,
                orgName: 'Nabil Bank',
                depName: 'Customer Support',
                calledAt,
                completedAt,
                dateKey: calledAt.toISOString().split('T')[0],
                servedBy: new mongoose.Types.ObjectId()
            });
        }

        await Token.insertMany(history);
        console.log(`Successfully seeded ${history.length} tokens for Nabil Bank AI training!`);
        process.exit(0);
    } catch (err) {
        console.error("Seed error:", err);
        process.exit(1);
    }
}

seedHistory();
