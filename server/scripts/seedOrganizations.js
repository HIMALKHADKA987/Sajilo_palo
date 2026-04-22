const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Organization = require('../models/Organization');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/himal_fyp';

const toBase64 = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const logoTemplates = {
  Bank: toBase64(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="20" fill="white"/><path d="M50 20L20 40H80L50 20Z" fill="#0369a1"/><rect x="25" y="45" width="10" height="30" rx="2" fill="#0369a1" opacity="0.8"/><rect x="45" y="45" width="10" height="30" rx="2" fill="#0369a1" opacity="0.8"/><rect x="65" y="45" width="10" height="30" rx="2" fill="#0369a1" opacity="0.8"/><rect x="15" y="75" width="70" height="5" rx="2" fill="#0369a1"/></svg>`),
  Hospital: toBase64(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="20" fill="white"/><path d="M50 85V15M15 50H85" stroke="#0f766e" stroke-width="12" stroke-linecap="round"/><rect x="20" y="20" width="60" height="60" rx="10" stroke="#0f766e" stroke-width="4" opacity="0.3"/></svg>`),
  Govt: toBase64(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="20" fill="white"/><circle cx="50" cy="50" r="35" stroke="#be123c" stroke-width="6"/><path d="M35 45L50 30L65 45V65H35V45Z" fill="#be123c"/><rect x="45" y="55" width="10" height="10" fill="white"/></svg>`)
};

const organizations = [
  // ═══════════════════════════════════
  //  HOSPITALS
  // ═══════════════════════════════════
  {
    orgId: 'hos-001',
    type: 'Hospital',
    name: 'Nobel Medical College',
    branch: 'Biratnagar',
    district: 'Morang',
    image: logoTemplates.Hospital,
    wait: { label: 'High', time: '45-60 min', level: 'High' },
    stats: { distanceKm: 3.2, closesAt: '8:00 PM', capacity: 150 }
  },
  {
    orgId: 'hos-002',
    type: 'Hospital',
    name: 'Koshi Hospital',
    branch: 'Biratnagar',
    district: 'Morang',
    image: logoTemplates.Hospital,
    wait: { label: 'Moderate', time: '20-35 min', level: 'Moderate' },
    stats: { distanceKm: 2.1, closesAt: '7:00 PM', capacity: 120 }
  },
  {
    orgId: 'hos-003',
    type: 'Hospital',
    name: 'Birat Medical College',
    branch: 'Tankisinwari',
    district: 'Morang',
    image: logoTemplates.Hospital,
    wait: { label: 'Low', time: '10-15 min', level: 'Low' },
    stats: { distanceKm: 4.5, closesAt: '7:30 PM', capacity: 100 }
  },
  {
    orgId: 'hos-004',
    type: 'Hospital',
    name: 'B&B Hospital',
    branch: 'Birtamode',
    district: 'Jhapa',
    image: logoTemplates.Hospital,
    wait: { label: 'Moderate', time: '25-40 min', level: 'Moderate' },
    stats: { distanceKm: 22.0, closesAt: '6:00 PM', capacity: 80 }
  },
  {
    orgId: 'hos-005',
    type: 'Hospital',
    name: 'Mechi Zonal Hospital',
    branch: 'Bhadrapur',
    district: 'Jhapa',
    image: logoTemplates.Hospital,
    wait: { label: 'High', time: '40-55 min', level: 'High' },
    stats: { distanceKm: 35.0, closesAt: '5:00 PM', capacity: 110 }
  },
  {
    orgId: 'hos-006',
    type: 'Hospital',
    name: 'BPKIHS',
    branch: 'Dharan',
    district: 'Sunsari',
    image: logoTemplates.Hospital,
    wait: { label: 'High', time: '50-70 min', level: 'High' },
    stats: { distanceKm: 18.0, closesAt: '8:00 PM', capacity: 200 }
  },

  // ═══════════════════════════════════
  //  BANKS
  // ═══════════════════════════════════
  {
    orgId: 'bnk-001',
    type: 'Bank',
    name: 'NMB Bank',
    branch: 'Biratnagar Main',
    district: 'Morang',
    image: logoTemplates.Bank,
    wait: { label: 'Moderate', time: '15-25 min', level: 'Moderate' },
    stats: { distanceKm: 1.2, closesAt: '5:00 PM', capacity: 60 }
  },
  {
    orgId: 'bnk-002',
    type: 'Bank',
    name: 'Global IME Bank',
    branch: 'Itahari',
    district: 'Sunsari',
    image: logoTemplates.Bank,
    wait: { label: 'Low', time: '5-10 min', level: 'Low' },
    stats: { distanceKm: 15.0, closesAt: '5:00 PM', capacity: 50 }
  },
  {
    orgId: 'bnk-003',
    type: 'Bank',
    name: 'NIC Asia Bank',
    branch: 'Damak',
    district: 'Jhapa',
    image: logoTemplates.Bank,
    wait: { label: 'Low', time: '10-15 min', level: 'Low' },
    stats: { distanceKm: 28.0, closesAt: '5:00 PM', capacity: 55 }
  },
  {
    orgId: 'bnk-004',
    type: 'Bank',
    name: 'Nepal Bank Limited',
    branch: 'Biratnagar',
    district: 'Morang',
    image: logoTemplates.Bank,
    wait: { label: 'High', time: '30-45 min', level: 'High' },
    stats: { distanceKm: 1.8, closesAt: '4:00 PM', capacity: 70 }
  },
  {
    orgId: 'bnk-005',
    type: 'Bank',
    name: 'Nabil Bank',
    branch: 'Itahari',
    district: 'Sunsari',
    image: logoTemplates.Bank,
    wait: { label: 'Moderate', time: '15-20 min', level: 'Moderate' },
    stats: { distanceKm: 14.5, closesAt: '5:00 PM', capacity: 65 }
  },

  // ═══════════════════════════════════
  //  GOVERNMENT OFFICES
  // ═══════════════════════════════════
  {
    orgId: 'gov-001',
    type: 'Govt Office',
    name: 'DAO Morang',
    branch: 'Biratnagar',
    district: 'Morang',
    image: logoTemplates.Govt,
    wait: { label: 'High', time: '50-70 min', level: 'High' },
    stats: { distanceKm: 2.0, closesAt: '4:00 PM', capacity: 200 }
  },
  {
    orgId: 'gov-002',
    type: 'Govt Office',
    name: 'CDO Office Jhapa',
    branch: 'Chandragadhi',
    district: 'Jhapa',
    image: logoTemplates.Govt,
    wait: { label: 'Moderate', time: '25-40 min', level: 'Moderate' },
    stats: { distanceKm: 40.0, closesAt: '4:00 PM', capacity: 150 }
  },
  {
    orgId: 'gov-003',
    type: 'Govt Office',
    name: 'Transport Management Office',
    branch: 'Biratnagar',
    district: 'Morang',
    image: logoTemplates.Govt,
    wait: { label: 'High', time: '60-90 min', level: 'High' },
    stats: { distanceKm: 3.5, closesAt: '3:30 PM', capacity: 180 }
  },
  {
    orgId: 'gov-004',
    type: 'Govt Office',
    name: 'Land Revenue Office',
    branch: 'Inaruwa',
    district: 'Sunsari',
    image: logoTemplates.Govt,
    wait: { label: 'Moderate', time: '30-45 min', level: 'Moderate' },
    stats: { distanceKm: 20.0, closesAt: '4:00 PM', capacity: 120 }
  }
];

(async () => {
  try {
    console.log('Connecting to MONGO_URI (redacted):', MONGO_URI.replace(/:([^@:]+)@/, ':****@'));
    await mongoose.connect(MONGO_URI, { dbName: 'himal_fyp' });
    console.log('Connected to DB');

    // Clear existing organizations
    await Organization.deleteMany({});
    console.log('Cleared existing organizations');

    // Insert new organizations
    await Organization.insertMany(organizations);
    console.log(`Successfully seeded ${organizations.length} organizations!`);

    // Print summary
    const banks = organizations.filter(o => o.type === 'Bank').length;
    const hospitals = organizations.filter(o => o.type === 'Hospital').length;
    const govt = organizations.filter(o => o.type === 'Govt Office').length;
    console.log(`  Hospitals: ${hospitals}`);
    console.log(`  Banks: ${banks}`);
    console.log(`  Govt Offices: ${govt}`);

    process.exit(0);
  } catch (e) {
    console.error('Error seeding organizations FULL ERROR:', e);
    process.exit(1);
  }
})();
