require('dotenv').config();
const mongoose = require('mongoose');
const Organization = require('../models/Organization');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/himal_fyp';

(async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to DB');
        const orgs = await Organization.find({}, 'name type image').lean();
        console.log('Total organizations found:', orgs.length);
        console.log(JSON.stringify(orgs, null, 2));
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
})();
