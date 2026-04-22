const express = require('express');
const router = express.Router();
const Token = require('../models/Token');

/**
 * GET /api/ai/ewt
 *
 * AI Wait Time Engine v2 — Per-Service EWMA
 *
 * Uses Exponentially Weighted Moving Average (EWMA) trained separately
 * for each individual service (e.g., Emergency Consultation vs Trauma Care).
 *
 * This means:
 *  - Emergency Consultation learns from Emergency tokens ONLY
 *  - Trauma Care learns from Trauma Care tokens ONLY
 *
 * The frontend sends both `serviceId` (department) and `serviceName` (exact service).
 * The AI trains per service name, and the baselines are also per service name.
 *
 * Formula:  EWMA_t = α * actual_t + (1 - α) * EWMA_(t-1)
 * α = 0.3 → 30% weight on newest token, 70% on historical memory
 *
 * Final wait = (EWMA speed per person × people in this specific service queue) / active staff
 */
router.get('/ewt', async (req, res) => {
  try {
    const { serviceId, orgId, serviceName } = req.query;
    if (!serviceId) return res.status(400).json({ error: 'serviceId required' });
    const todayStr = new Date().toISOString().split('T')[0];

    // ── 1. Count people waiting in the whole department (Priority Awareness) ──
    const deptQuery = { 
      depId: serviceId, 
      dateKey: todayStr, 
      status: { $in: ['Waiting', 'Next'] } 
    };
    if (orgId) deptQuery.orgId = orgId;

    // Total waiting in department (for baseline logic)
    const totalWaitingInDept = await Token.countDocuments(deptQuery);

    // Count Priority users in the WHOLE department (they jump any service line)
    const priorityInDept = await Token.countDocuments({
      ...deptQuery,
      priority: { $in: ['VIP', 'Express', 'Emergency', 'Special'] }
    });

    // Count Regular users specifically for THIS service
    const regularServiceQuery = { ...deptQuery, priority: 'Regular' };
    if (serviceName) regularServiceQuery.service = serviceName;
    const regularsInService = await Token.countDocuments(regularServiceQuery);

    // If nobody relevant is waiting, return Ready Now
    if (totalWaitingInDept === 0) {
      return res.json({ 
        avgMinutesPerPerson: 0, 
        staffCount: 1, 
        isReady: true,
        priorityInDept: 0,
        regularsInService: 0
      });
    }

    // ── 2. Fetch last 50 completed tokens — filtered by SERVICE NAME ─────────
    // This ensures Emergency Consultation only learns from Emergency data,
    // and Trauma Care only learns from Trauma Care data.
    const historyQuery = {
      depId: serviceId,
      status: 'Complete',
      completedAt: { $ne: null },
      calledAt: { $ne: null },
    };
    if (serviceName) historyQuery.service = serviceName;

    const recentCompleted = await Token.find(historyQuery)
      .sort({ completedAt: -1 }) // newest first — ensures latest data is always captured
      .limit(50)
      .lean();

    // Reverse to oldest→newest order for EWMA (so recent tokens have final say)
    recentCompleted.reverse();

    // ── 3. Filter realistic tokens (>= 10 seconds, <= 15 minutes) ───────────
    // 15 min cap for emergency dept — prevents "forgot to click Complete" outliers
    const MAX_REALISTIC_MINS = 15;
    const realisticTokens = recentCompleted.filter(t => {
      const ms   = new Date(t.completedAt) - new Date(t.calledAt);
      const mins = ms / 60000;
      return mins >= (10 / 60) && mins <= MAX_REALISTIC_MINS;
    });

    // ── 4. Dynamic Baselines from 'Real' Data ──────────────────────────────
    let dynamicBaseline = 10;
    let minSpeed = 5;
    let maxSpeed = 15;

    try {
      // Aggregate per-service averages to find the True Range of the department
      const serviceAverages = await Token.aggregate([
        { $match: { depId: serviceId, status: 'Complete', completedAt: { $ne: null }, calledAt: { $ne: null } } },
        { $project: { 
            service: 1,
            duration: { $divide: [{ $subtract: ["$completedAt", "$calledAt"] }, 60000] } 
        } },
        { $match: { duration: { $gte: 0.1, $lte: 30 } } },
        { $group: { _id: "$service", avgSpeed: { $avg: "$duration" } } }
      ]);

      if (serviceAverages.length > 0) {
        const speeds = serviceAverages.map(s => s.avgSpeed);
        minSpeed = Math.min(...speeds);
        maxSpeed = Math.max(...speeds);
        dynamicBaseline = speeds.reduce((a, b) => a + b, 0) / speeds.length;
      }
    } catch (e) {
      console.error('[AI Range Aggregation Error]', e);
    }

    // PRIORITY: Specific Map (if exists) -> Dynamic Dept History -> Hardcoded Default
    const baseline = dynamicBaseline || serviceBaselines[serviceName] || 10;

    // ── 5. Count active staff for this department ──────────────────────────
    const staffQuery = { depId: serviceId, dateKey: todayStr, status: { $in: ['Complete', 'Next'] } };
    if (orgId) staffQuery.orgId = orgId;
    const activeStaffIds = await Token.distinct('servedBy', staffQuery);
    const staffCount = Math.max(1, activeStaffIds.filter(Boolean).length);

    // ── 6. Prepare Data & Execute Python AI Engine ───────────────────────────
    const historyMins = realisticTokens.map(t => (new Date(t.completedAt) - new Date(t.calledAt)) / 60000);

    const pythonInput = {
      history: historyMins,
      queue_count: (regularsInService || 0) + (priorityInDept || 0),
      staff_count: staffCount,
      baseline,
      alpha: 0.3
    };

    const { spawn } = require('child_process');
    const path = require('path');
    const pythonExe = process.platform === 'win32' ? 'python' : 'python3';
    const scriptPath = path.join(__dirname, '../python/predict.py');
    const pyProcess = spawn(pythonExe, [scriptPath]);
    
    let resultData = '';
    let errorData = '';
    pyProcess.stdout.on('data', d => resultData += d.toString());
    pyProcess.stderr.on('data', d => errorData += d.toString());

    pyProcess.on('close', (code) => {
      if (code !== 0 || errorData) {
        return res.json({
          avgMinutesPerPerson: baseline,
          minSpeed, maxSpeed,
          staffCount, isReady: false,
          priorityInDept, regularsInService,
          source: 'JS-Fallback'
        });
      }

      try {
        const prediction = JSON.parse(resultData);
        const speed = Math.min(30, prediction.prediction || baseline);
        
        const logService = serviceName || `Dept. Aggregate (Min: ${minSpeed.toFixed(1)}m, Max: ${maxSpeed.toFixed(1)}m)`;
        const totalWait = Math.round((speed * ((regularsInService || 0) + (priorityInDept || 0))) / staffCount);
        
        console.log(`[AI Python Success] service="${logService}" speed=${speed.toFixed(1)}min totalWait=${totalWait}min`);

        res.json({
          avgMinutesPerPerson: speed,
          minSpeed: serviceName ? speed : Math.min(speed, minSpeed),
          maxSpeed: serviceName ? speed : Math.max(speed, maxSpeed),
          staffCount,
          isReady: false,
          priorityInDept,
          regularsInService,
          source: 'Python-AI-Engine'
        });
      } catch (e) {
        res.status(500).json({ error: 'Failed to parse AI result' });
      }
    });

    pyProcess.stdin.write(JSON.stringify(pythonInput));
    pyProcess.stdin.end();

  } catch (err) {
    console.error('[AI v2] Error:', err.message);
    res.status(500).json({ error: 'AI prediction failed' });
  }
});

module.exports = router;
