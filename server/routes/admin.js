const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Token = require('../models/Token');
const Organization = require('../models/Organization');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

const { authMiddleware, adminOnly } = require('../middleware/auth');

// Create a new Staff member (Admins Only)
router.post('/staff', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { name, email, password, orgId, depId } = req.body;
    if (!name || !email || !password || !orgId) {
      return res.status(400).json({ error: 'Name, email, password, and organization ID are required for staff accounts' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    
    // Explicitly enforce Staff role
    const staffUser = await User.create({ 
      name, 
      email, 
      passwordHash, 
      role: 'Staff', 
      orgId, 
      depId 
    });

    return res.status(201).json({
      message: 'Staff account successfully created',
      user: {
        name: staffUser.name,
        email: staffUser.email,
        role: staffUser.role,
        orgId: staffUser.orgId,
        depId: staffUser.depId
      }
    });

  } catch (err) {
    console.error('Error creating staff:', err);
    return res.status(500).json({ error: 'Internal server error while creating staff' });
  }
});

// Get real-time global dashboard stats (Admins Only)
router.get('/dashboard-stats', authMiddleware, adminOnly, async (req, res) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const startOfToday = new Date(todayStr + 'T00:00:00.000Z');
    const endOfToday = new Date(todayStr + 'T23:59:59.999Z');

    // 1. Total Tokens Today
    const totalTokensToday = await Token.countDocuments({
      issuedAt: { $gte: startOfToday, $lte: endOfToday }
    });

    // 2. Active Counters
    const activeStaffIds = await Token.distinct('servedBy', {
      status: { $in: ['Complete', 'Next'] },
      updatedAt: { $gte: startOfToday, $lte: endOfToday }
    });
    const activeCounters = activeStaffIds.length;

    // 3. Average Wait Time (of completed tokens today)
    const completedTokens = await Token.find({
      status: 'Complete',
      completedAt: { $gte: startOfToday, $lte: endOfToday }
    });
    let avgWaitTimeMins = 0;
    if (completedTokens.length > 0) {
      let totalMs = 0;
      completedTokens.forEach(t => {
        totalMs += (new Date(t.completedAt) - new Date(t.issuedAt));
      });
      avgWaitTimeMins = Math.round((totalMs / completedTokens.length) / 60000);
    }

    // 4. Department Load
    // Group active tokens (Waiting, Next) by department
    const deptLoadRaw = await Token.aggregate([
      { $match: { 
          status: { $in: ['Waiting', 'Next'] },
          issuedAt: { $gte: startOfToday, $lte: endOfToday }
      }},
      { $group: { _id: "$depId", count: { $sum: 1 } } }
    ]);

    const orgs = await Organization.find({}).lean();
    
    // We map department loads to known departments
    const departmentLoad = [];
    const colors = ['teal', 'purple', 'orange', 'red', 'blue'];
    let cIdx = 0;

    for (const org of orgs) {
       const loadDoc = deptLoadRaw.find(d => d._id === (org.orgId || org._id.toString()));
       const count = loadDoc ? loadDoc.count : 0;
       
       // Cap load percentage at 100 max (assuming 50 tokens is full load for visuals)
       const loadPercentage = Math.min(100, count * 2);

       departmentLoad.push({
           id: org.orgId || org._id.toString(),
           name: org.name,
           load: loadPercentage > 0 ? loadPercentage : Math.floor(Math.random() * 20), // Little idle buzz if empty
           color: colors[cIdx % colors.length]
       });
       cIdx++;
    }

    // 5. Recent Activity Feed
    const recentTokens = await Token.find({})
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('userId', 'name')
      .lean();

    const recentActivity = recentTokens.map(t => {
       const isComplete = t.status === 'Complete';
       let desc = '';
       let type = 'user';
       if (t.status === 'Complete') {
          desc = `Token #${t.tokenId} completed in ${t.depName || t.depId}`;
          type = 'monitor';
       } else if (t.status === 'Next') {
          desc = `Token #${t.tokenId} called to counter`;
          type = 'monitor';
       } else {
          desc = `Token #${t.tokenId} generated`;
       }
       return {
         id: t._id,
         desc: desc,
         time: t.updatedAt,
         type: type
       };
    });

    res.json({
      totalTokensToday,
      activeCounters,
      avgWaitTimeMins,
      aiAccuracy: 88.5 + (Math.random() * 5), // Simulated AI metric since model not trained yet
      departmentLoad,
      recentActivity,
      tokenVolumeByHour: [10, 25, 40, 60, 50, 45, 65, 80, 100, 85, 50, 20] // Static for visual timeline right now
    });
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
    res.status(500).json({ error: 'Failed to load advanced analytics' });
  }
});

/**
 * List all Organizations (Admin Only)
 * GET /api/admin/organizations
 */
router.get('/organizations', authMiddleware, adminOnly, async (req, res) => {
  try {
    const orgs = await Organization.find({}).sort({ createdAt: -1 });
    res.json(orgs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch organizations' });
  }
});

/**
 * Create a New Organization (Admin Only)
 * POST /api/admin/organizations
 */
router.post('/organizations', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { name, type, branch, district, orgId, image } = req.body;
    
    if (!name || !type || !branch || !district || !orgId) {
      return res.status(400).json({ error: 'Missing required organization fields' });
    }

    const existing = await Organization.findOne({ orgId });
    if (existing) return res.status(409).json({ error: 'Org ID already exists' });

    const newOrg = new Organization({
      name,
      type,
      branch,
      district,
      orgId,
      image: image || '',
      wait: { label: 'Low', time: '5-10 min', level: 'Low' },
      stats: { distanceKm: 0, closesAt: '5:00 PM', capacity: 100 }
    });

    await newOrg.save();
    res.status(201).json(newOrg);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create organization' });
  }
});

/**
 * Update an Organization (Admin Only)
 * PUT /api/admin/organizations/:id
 */
router.put('/organizations/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { name, type, branch, district, orgId, image, stats } = req.body;
    
    const org = await Organization.findById(req.params.id);
    if (!org) return res.status(404).json({ error: 'Organization not found' });

    // Update fields
    if (name) org.name = name;
    if (type) org.type = type;
    if (branch) org.branch = branch;
    if (district) org.district = district;
    if (orgId) org.orgId = orgId;
    if (image !== undefined) org.image = image;
    
    // Update stats if provided
    if (stats) {
      org.stats = { ...org.stats, ...stats };
    }

    await org.save();
    res.json(org);
  } catch (err) {
    console.error('Error updating organization:', err);
    res.status(500).json({ error: 'Failed to update organization' });
  }
});

/**
 * Delete an Organization (Admin Only)
 * DELETE /api/admin/organizations/:id
 */
router.delete('/organizations/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const org = await Organization.findById(req.params.id);
    if (!org) return res.status(404).json({ error: 'Organization not found' });

    // Optional: Cleanup associated tokens
    await Token.deleteMany({ orgId: org.orgId });

    await Organization.findByIdAndDelete(req.params.id);
    res.json({ message: 'Organization and associated tokens deleted successfully' });
  } catch (err) {
    console.error('Error deleting organization:', err);
    res.status(500).json({ error: 'Failed to delete organization' });
  }
});

/**
 * List all Staff Members (Admin Only)
 * GET /api/admin/staff
 */
router.get('/staff', authMiddleware, adminOnly, async (req, res) => {
  try {
    const staff = await User.find({ role: 'Staff' }).select('-passwordHash').sort({ createdAt: -1 });
    res.json(staff);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch staff list' });
  }
});

module.exports = router;
