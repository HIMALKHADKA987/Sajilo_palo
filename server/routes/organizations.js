const express = require('express');
const Organization = require('../models/Organization');
const Token = require('../models/Token');
const router = express.Router();

// GET all organizations (public)
router.get('/', async (req, res) => {
  try {
    const orgs = await Organization.find({}).sort({ type: 1, name: 1 });
    
    // Enrich with real-time active token counts
    const enriched = await Promise.all(orgs.map(async (org) => {
      const activeTokens = await Token.countDocuments({
        orgId: org.orgId,
        status: { $in: ['Waiting', 'Next'] }
      });

      return {
        id: org.orgId,
        type: org.type,
        name: org.name,
        branch: org.branch,
        district: org.district,
        image: org.image,
        wait: org.wait,
        stats: org.stats,
        activeTokens // Real live count
      };
    }));

    return res.json(enriched);
  } catch (err) {
    console.error('Error fetching organizations:', err);
    return res.status(500).json({ error: 'Failed to fetch organizations' });
  }
});

// GET single organization by orgId
router.get('/:id', async (req, res) => {
  try {
    const org = await Organization.findOne({ orgId: req.params.id });
    if (!org) return res.status(404).json({ error: 'Organization not found' });

    const activeTokens = await Token.countDocuments({
      orgId: org.orgId,
      status: { $in: ['Waiting', 'Next'] }
    });

    return res.json({
      id: org.orgId,
      type: org.type,
      name: org.name,
      branch: org.branch,
      district: org.district,
      image: org.image,
      wait: org.wait,
      stats: org.stats,
      activeTokens
    });
  } catch (err) {
    console.error('Error fetching organization:', err);
    return res.status(500).json({ error: 'Failed to fetch organization' });
  }
});

module.exports = router;
