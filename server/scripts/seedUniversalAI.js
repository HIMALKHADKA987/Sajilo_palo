require('dotenv').config();
const mongoose = require('mongoose');
const Organization = require('../models/Organization');
const Token = require('../models/Token');

const DEPARTMENTS = {
    "Hospital": ["dep-h-001", "dep-h-002", "dep-h-003"],
    "Bank": ["dep-b-001", "dep-b-002", "dep-b-003"],
    "Government": ["dep-g-001", "dep-g-002", "dep-g-003"]
};

const SERVICES = {
    "dep-h-001": ["Emergency Consultation", "Trauma Care"],
    "dep-h-002": ["OPD Consultation"],
    "dep-h-003": ["Lab Test"],
    "dep-b-001": ["Account Opening", "Customer Support"],
    "dep-b-002": ["Loan Application"],
    "dep-b-003": ["Cash Deposit", "Withdrawal"],
    "dep-g-001": ["Document Verification", "General Inquiry"],
    "dep-g-002": ["New Application", "License Renewal"],
    "dep-g-003": ["Information Desk"]
};

async function seedAll() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Master Seed: Connected to MongoDB...");

        const orgs = await Organization.find();
        console.log(`Master Seed: Found ${orgs.length} Organizations.`);

        const allTokens = [];
        const now = new Date();

        for (const org of orgs) {
            const depList = DEPARTMENTS[org.type] || DEPARTMENTS["Hospital"];
            
            for (const depId of depList) {
                const services = SERVICES[depId] || ["General Service"];
                
                for (const serviceName of services) {
                    console.log(`Seeding training data for: ${org.name} -> ${serviceName}`);
                    
                    // 25 tokens per service for training
                    for (let i = 0; i < 25; i++) {
                        const calledAt = new Date(now.getTime() - (i * 1800000)); // Every 30 mins
                        const baseMins = depId.includes('h') ? 8 : depId.includes('b') ? 12 : 20;
                        const actualMins = baseMins + (Math.random() * 5); 
                        const completedAt = new Date(calledAt.getTime() + actualMins * 60000);

                        allTokens.push({
                            tokenId: `${org.name.substring(0,3).toUpperCase()}-${100+i}`,
                            name: `Seed User ${i}`,
                            service: serviceName,
                            priority: 'Regular',
                            status: 'Complete',
                            orgId: org.id,
                            depId: depId,
                            orgName: org.name,
                            depName: depId, // simplified
                            calledAt,
                            completedAt,
                            dateKey: calledAt.toISOString().split('T')[0],
                            servedBy: new mongoose.Types.ObjectId()
                        });
                    }
                }
            }
        }

        // Wipe old tokens to prevent duplicate training noise
        await Token.deleteMany({ status: 'Complete' });
        
        // Chunk inserts to avoid memory issues
        const CHUNK_SIZE = 500;
        for (let i = 0; i < allTokens.length; i += CHUNK_SIZE) {
            await Token.insertMany(allTokens.slice(i, i + CHUNK_SIZE));
            console.log(`Inserted chunk ${i / CHUNK_SIZE + 1}...`);
        }

        console.log(`SUCCESS: Seeded ${allTokens.length} tokens for Master AI Training!`);
        process.exit(0);
    } catch (err) {
        console.error("Master Seed Error:", err);
        process.exit(1);
    }
}

seedAll();
