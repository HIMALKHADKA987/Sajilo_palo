const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Token = require('../models/Token');
const Organization = require('../models/Organization');
const { authMiddleware, staffOnly } = require('../middleware/auth');

// Utility to notify clients via Socket.IO
const notifyQueueUpdate = (req, orgId, depId) => {
  const io = req.app.get('io');
  if (io) {
    if (orgId) io.to(`org_${orgId.toString()}`).emit('queue_updated', { orgId: orgId.toString() });
    if (depId) io.to(`dept_${depId.toString()}`).emit('queue_updated', { depId: depId.toString() });
  }
};

const notifyTokenUpdate = (req, token) => {
  const io = req.app.get('io');
  if (io && token && token._id) {
    io.to(`token_${token._id.toString()}`).emit('token_updated', token);
  }
};

const notifyTokenHandover = (req, oldTokenId, newToken) => {
  const io = req.app.get('io');
  if (io && oldTokenId && newToken) {
    io.to(`token_${oldTokenId.toString()}`).emit('token_transferred', {
      oldTokenId: oldTokenId.toString(),
      newTokenId: newToken._id.toString(),
      newDisplayId: newToken.tokenId,
      department: newToken.depName
    });
  }
};

// ============================================================
// SPECIFIC ROUTES FIRST (before /:tokenId catch-all)
// ============================================================

/**
 * Get active queue for a specific organization across all departments
 * GET /api/tokens/queue/:orgId
 */
router.get('/queue/:orgId', async (req, res) => {
  try {
    const { orgId } = req.params;
    const today = new Date().toISOString().split('T')[0];
    const activeTokens = await Token.find({
      orgId,
      dateKey: today,
      status: { $in: ['Waiting', 'Next'] }
    }).sort({ issuedAt: 1 });
    res.json(activeTokens);
  } catch (err) {
    console.error('Error fetching org queue:', err);
    res.status(500).json({ error: 'Failed to fetch queue' });
  }
});

/**
 * Get active queue for a specific department
 * GET /api/tokens/queue/:orgId/:depId
 */
router.get('/queue/:orgId/:depId', async (req, res) => {
  try {
    const { orgId, depId } = req.params;
    const activeTokens = await Token.aggregate([
      {
        $match: {
          orgId,
          depId,
          status: { $in: ['Waiting', 'Next'] }
        }
      },
      {
        $addFields: {
          priorityScore: {
            $switch: {
              branches: [
                { case: { $eq: ['$status', 'Next'] }, then: 10 },
                { case: { $eq: ['$priority', 'Emergency'] }, then: 5 },
                { case: { $eq: ['$priority', 'Special'] }, then: 4 },
                { case: { $eq: ['$priority', 'VIP'] }, then: 3 },
                { case: { $eq: ['$priority', 'Express'] }, then: 2 }
              ],
              default: 1
            }
          }
        }
      },
      {
        // Sort by priorityScore descending, then time
        $sort: {
          priorityScore: -1,
          issuedAt: 1
        }
      }
    ]);
    res.json(activeTokens);
  } catch (err) {
    console.error('Error fetching queue:', err);
    res.status(500).json({ error: 'Failed to fetch queue' });
  }
});

/**
 * Get active token for a specific user
 * GET /api/tokens/active/:userId
 */
router.get('/active/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const activeToken = await Token.findOne({
      userId,
      status: { $in: ['Waiting', 'Next', 'Missed'] }
    }).sort({ issuedAt: -1 });
    res.json(activeToken);
  } catch (err) {
    console.error('Error fetching active token:', err);
    res.status(500).json({ error: 'Failed to fetch active token' });
  }
});

// Diagnostic route
router.get('/diagnose', async (req, res) => {
  const allTokens = await Token.find({}).sort({ issuedAt: -1 }).limit(3);
  res.json({
    host: mongoose.connection.host,
    name: mongoose.connection.name,
    readyState: mongoose.connection.readyState,
    recentTokens: allTokens
  });
});


/**
 * Get service history for a staff member
 * GET /api/tokens/history/:userId
 */
router.get('/history/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const todayStr = new Date().toISOString().split('T')[0];
    const startOfToday = new Date(todayStr + 'T00:00:00.000Z');
    const endOfToday = new Date(todayStr + 'T23:59:59.999Z');

    console.log(`[DEBUG] Fetching history for staff: ${userId}`);
    console.log(`[DEBUG] UTC Range: ${startOfToday.toISOString()} to ${endOfToday.toISOString()}`);

    // 1. Get recent history (limited to 10)
    const history = await Token.find({
      servedBy: userId,
      status: { $in: ['Complete', 'Missed'] }
    })
    .sort({ completedAt: -1 })
    .limit(10);

    // 2. Get total served TODAY (based on work time, not issue time)
    const totalServedToday = await Token.countDocuments({
      servedBy: userId,
      status: 'Complete',
      completedAt: { $gte: startOfToday, $lte: endOfToday }
    });

    // 3. Get total served ALL TIME for this user
    const totalServedAllTime = await Token.countDocuments({
      servedBy: userId,
      status: 'Complete'
    });

    console.log(`[DEBUG] Result: Today=${totalServedToday}, AllTime=${totalServedAllTime}, HistoryCount=${history.length}`);

    res.json({
      history,
      totalServedToday,
      totalServedAllTime
    });
  } catch (err) {
    console.error('Error fetching history:', err);
    res.status(500).json({ error: 'Failed' });
  }
});

/**
 * Get accurate queue position and people ahead
 * GET /api/tokens/position/:tokenId
 */
router.get('/position/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let token;
    
    if (mongoose.Types.ObjectId.isValid(id)) {
      token = await Token.findById(id);
    } else {
      // Fallback for any legacy links using tokenId (may be inaccurate if duplicates exist)
      token = await Token.findOne({ tokenId: id }).sort({ issuedAt: -1 });
    }

    if (!token) return res.status(404).json({ error: 'Token not found' });
    if (token.status === 'Complete' || token.status === 'Missed') {
      return res.json({ position: 0, peopleAhead: 0, status: token.status });
    }

    // Professional Priority Hierarchy: Emergency (5) > Special (4) > VIP (3) > Express (2) > Regular (1)
    const priorityMap = { 'Emergency': 5, 'Special': 4, 'VIP': 3, 'Express': 2, 'Regular': 1 };
    const myPriorityVal = priorityMap[token.priority] || 1;
    const higherPriorities = Object.keys(priorityMap).filter(p => priorityMap[p] > myPriorityVal);

    let peopleAhead = 0;

    if (token.status === 'Next') {
      // If I'm 'Next', only other 'Next' tokens that were called before me are ahead
      peopleAhead = await Token.countDocuments({
        orgId: token.orgId,
        depId: token.depId,
        dateKey: token.dateKey,
        status: 'Next',
        issuedAt: { $lt: token.issuedAt }
      });
    } else {
      // If I'm 'Waiting', everyone 'Next' is ahead + higher priority 'Waiting' + same priority earlier 'Waiting'
      const nextCount = await Token.countDocuments({
        orgId: token.orgId,
        depId: token.depId,
        dateKey: token.dateKey,
        status: 'Next'
      });

      const waitingAhead = await Token.countDocuments({
        orgId: token.orgId,
        depId: token.depId,
        dateKey: token.dateKey,
        status: 'Waiting',
        $or: [
          { priority: { $in: higherPriorities } },
          { priority: token.priority, issuedAt: { $lt: token.issuedAt } }
        ]
      });

      peopleAhead = nextCount + waitingAhead;
    }

    res.json({
      position: peopleAhead + 1,
      peopleAhead,
      status: token.status,
      counter: token.counter,
      tokenId: token.tokenId,
      orgName: token.orgName,
      depName: token.depName,
      service: token.service,
      issuedAt: token.issuedAt,
      priority: token.priority
    });
  } catch (err) {
    console.error('Error calculating position:', err);
    res.status(500).json({ error: 'Failed' });
  }
});

// ============================================================
// GENERATE - POST /api/tokens
// ============================================================

/**
 * Generate a new Token
 * POST /api/tokens
 */
  router.post('/', async (req, res) => {
  try {
    const { name, service, priority, orgId, depId, orgName, depName, orgType, serviceId, userId, documents } = req.body;

    if (!name || !service || !orgId || !depId) {
      return res.status(400).json({ error: 'Missing required fields: name, service, orgId, depId' });
    }

    // --- ENFORCE OPERATIONAL HOURS ---
    const org = await Organization.findOne({ orgId });
    if (org && org.stats && org.stats.closesAt) {
        const now = new Date();
        const [time, modifier] = org.stats.closesAt.split(' ');
        let [hours, minutes] = time.split(':').map(Number);
        
        if (modifier === 'PM' && hours < 12) hours += 12;
        if (modifier === 'AM' && hours === 12) hours = 0;

        const closingTime = new Date();
        closingTime.setHours(hours, minutes, 0, 0);

        if (now > closingTime) {
            return res.status(403).json({ 
                error: 'Organization Closed', 
                message: `This organization closed at ${org.stats.closesAt}. Token generation is disabled until tomorrow.` 
            });
        }
    }

    const dateKey = new Date().toISOString().split('T')[0];
    let attempts = 0;
    let newToken = null;

      // Find the highest existing token number for today for this specific Org+Dep
      const todayTokens = await Token.find({
        orgId,
        depId,
        dateKey
      }).select('tokenId').lean();

      let maxNum = 0;
      todayTokens.forEach(t => {
        const num = parseInt(t.tokenId.replace(/^[A-Z]-/, ''), 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      });

    while (attempts < 3) {
      // Determine prefix based on priority
      let prefix = 'A-';
      if (priority === 'VIP' || priority === 'Special') prefix = 'V-';
      if (priority === 'Emergency') prefix = 'E-';
      if (priority === 'Express') prefix = 'X-';

      const nextNum = (maxNum + 1).toString().padStart(3, '0');
      const tokenId = `${prefix}${nextNum}`;

      // Get current queue count for this department to estimate wait
      const lineAhead = await Token.countDocuments({
        orgId,
        depId,
        dateKey,
        status: 'Waiting'
      });

      let initialWait = (lineAhead + 1) * 5;
      if (priority === 'Emergency') initialWait = 0;
      if (priority === 'VIP' || priority === 'Express' || priority === 'Special') initialWait = Math.floor(initialWait * 0.3);

      try {
        const mappedDocs = (documents || []).map(d => ({
          fileName: d.fileName,
          fileUrl: d.url || d.fileUrl,
          fileType: d.fileType
        }));

        newToken = new Token({
          tokenId,
          dateKey,
          name,
          service,
          serviceId,
          priority,
          orgId,
          depId,
          orgName,
          depName,
          orgType,
          userId,
          initialWait,
          documents: mappedDocs
        });

        const savedToken = await newToken.save();
        newToken = savedToken; // Mark as saved
        break; // Success!
      } catch (err) {
        if (err.code === 11000) { // Duplicate key error
          attempts++;
          maxNum++; // Increment the number for the next attempt
          newToken = null; // Unset it so we know it failed
          continue;
        }
        throw err;
      }
    }

    if (!newToken || newToken.isNew) throw new Error("Failed to generate unique token ID after 3 attempts");

    // Broadcast to dashboard
    notifyQueueUpdate(req, orgId, depId);

    // Return the full object
    res.status(201).json(newToken);
  } catch (err) {
    console.error('Error generating token:', err.message, err.code);
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Token ID conflict, please try again.' });
    }
    res.status(500).json({ error: 'Failed to generate token', detail: err.message });
  }
});

/**
 * Get accurate recent visits for a user from the Database
 * GET /api/tokens/user/:userId/recent
 */
router.get('/user/:userId/recent', async (req, res) => {
  try {
    const { userId } = req.params;
    const tokens = await Token.find({ userId })
      .sort({ issuedAt: -1 })
      .limit(10);
    res.json(tokens);
  } catch (err) {
    console.error('Error fetching recent visits:', err);
    res.status(500).json({ error: 'Failed to fetch recent visits' });
  }
});

// ============================================================
// GENERIC /:tokenId ROUTES (must come AFTER specific routes)
// ============================================================

/**
 * Get a specific token by its ID (e.g., A-782)
 * GET /api/tokens/:tokenId
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let token;

    if (mongoose.Types.ObjectId.isValid(id)) {
      token = await Token.findById(id);
    } else {
      token = await Token.findOne({ tokenId: id }).sort({ issuedAt: -1 });
    }
    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }
    res.json(token);
  } catch (err) {
    console.error('Error fetching token by ID:', err);
    res.status(500).json({ error: 'Failed to fetch token' });
  }
});

router.put('/:id/status', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, counter, servedBy, isVerified } = req.body;
    let token;

    if (mongoose.Types.ObjectId.isValid(id)) {
      token = await Token.findById(id);
    } else {
      token = await Token.findOne({ tokenId: id }).sort({ issuedAt: -1 });
    }

    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    // --- CONCURRENCY ARMOR (Deep Audit Fix) ---
    // If calling a token to a counter, ensure nobody else just claimed it
    if (status === 'Next' && token.status === 'Next' && token.servedBy && token.servedBy.toString() !== (servedBy || req.user.uid)) {
        return res.status(409).json({ error: 'This token has already been claimed by another counter.' });
    }

    token.status = status;
    if (counter) token.counter = counter;
    if (servedBy) token.servedBy = servedBy;
    if (typeof isVerified !== 'undefined') token.isVerified = isVerified;
    
    if (status === 'Next') {
      token.calledAt = Date.now();
    }
    
    if (status === 'Complete') token.completedAt = Date.now();

    // Ensure data consistency for stats
    if (!token.dateKey) {
      token.dateKey = new Date(token.issuedAt || Date.now()).toISOString().split('T')[0];
    }
    if ((status === 'Complete' || status === 'Missed') && !token.servedBy && req.user.uid) {
      token.servedBy = req.user.uid;
    }

    await token.save();

    // Broadcast to department dashboard
    if (token.orgId && token.depId) {
      notifyQueueUpdate(req, token.orgId.toString(), token.depId.toString());
    }

    // Broadcast directly to the specific token holder's screen
    notifyTokenUpdate(req, token);

    res.json(token);
  } catch (err) {
    console.error('CRITICAL ERROR updating token status:', err);
    res.status(500).json({ 
      error: 'Failed to update token status', 
      details: err.message 
    });
  }
});

/**
 * Service Routing: Transfer Token to Another Department
 * POST /api/tokens/:id/transfer
 */
router.post('/:id/transfer', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { targetOrgId, targetDepId, targetOrgName, targetDepName, targetService, staffId } = req.body;
    
    // 1. Fetch existing token
    let oldToken;
    if (mongoose.Types.ObjectId.isValid(id)) {
      oldToken = await Token.findById(id);
    } else {
      oldToken = await Token.findOne({ tokenId: id }).sort({ issuedAt: -1 });
    }

    if (!oldToken) {
      return res.status(404).json({ error: 'Original token not found' });
    }

    // 2. Mark old token as complete
    oldToken.status = 'Complete';
    oldToken.completedAt = Date.now();
    oldToken.servedBy = staffId || req.user?._id;
    await oldToken.save();

    // 3. Generate New Token logic parameters
    const dateKey = new Date().toISOString().split('T')[0];
    
    // Find highest token in target department to generate ID
    const todayTokens = await Token.find({
      orgId: targetOrgId,
      depId: targetDepId,
      dateKey
    }).select('tokenId').lean();

    // 3. Mark old token as complete
    oldToken.status = 'Complete';
    oldToken.completedAt = new Date();
    await oldToken.save();

    let maxNum = 0;
    todayTokens.forEach(t => {
      const num = parseInt(t.tokenId.replace(/^[A-Z]-/, ''), 10);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    });

    const prefix = 'V-'; // Special Tier for Transfers
    const nextNum = (maxNum + 1).toString().padStart(3, '0');
    const newTokenId = `${prefix}${nextNum}`;

    // 4. Create new token
    const newToken = new Token({
      tokenId: newTokenId,
      name: oldToken.name, // Carry over customer name
      service: targetService,
      priority: 'Special', // Boost priority since they were transferred
      orgId: targetOrgId,
      depId: targetDepId,
      orgName: targetOrgName || oldToken.orgName,
      depName: targetDepName,
      status: 'Waiting',
      issuedAt: new Date(),
      dateKey: dateKey,
      userId: oldToken.userId, // Maintain association if user was logged in
      documents: oldToken.documents, // Carry over uploaded documents
      isVerified: true, // Bypass check-in since staff transferred them
      isReentry: false
    });

    await newToken.save();

    // 5. Fire socket events for both departments
    // Update old department (removes from active queue)
    notifyQueueUpdate(req, oldToken.orgId.toString(), oldToken.depId.toString());
    
    // Update new department (adds to active queue)
    notifyQueueUpdate(req, newToken.orgId.toString(), newToken.depId.toString());

    // Update the specific user's app about the status change of the old token
    notifyTokenUpdate(req, oldToken);

    // Notify the user about the handover (this triggers the morph animation on mobile)
    notifyTokenHandover(req, oldToken._id, newToken);
    
    // Also update the new token normally
    notifyTokenUpdate(req, newToken);

    res.json({ previous: oldToken, new: newToken });
  } catch (err) {
    console.error('CRITICAL ERROR transferring token:', err);
    res.status(500).json({ error: 'Failed to transfer token', details: err.message });
  }
});

/**
 * Verify Arrival via QR Scan
 * POST /api/tokens/verify-arrival
 */
router.post('/verify-arrival', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { tokenId, staffId } = req.body;
    if (!tokenId) return res.status(400).json({ error: 'Missing tokenId' });

    const token = await Token.findById(tokenId);
    if (!token) return res.status(404).json({ error: 'Token not found' });

    // Security Rule: ONLY allow arrival verification AFTER the token has been officially CALLED (status 'Next')
    if (token.status === 'Waiting') {
      return res.status(400).json({ 
        error: 'Unauthorized Action', 
        message: 'This token has not been called yet. Verification is only allowed after the staff member calls your number.' 
      });
    }

    if (token.status !== 'Next') {
      return res.status(400).json({ error: `Token is in ${token.status} state, and cannot be verified.` });
    }

    // Capture the staff member's counter if available from their profile
    // (Note: In a true prod env, we'd pull this from the Staff DB record)
    const staffMember = await mongoose.model('User').findById(staffId);
    
    // Update status to 'Next' (being served)
    token.status = 'Next';
    token.isVerified = true;
    token.servedBy = staffId;
    token.calledAt = new Date();
    token.counter = staffMember?.counter || 'QR';
    
    await token.save();

    // Broadcast updates
    notifyQueueUpdate(req, token.orgId.toString(), token.depId.toString());
    notifyTokenUpdate(req, token);

    res.json({ message: 'Arrival verified', token });
  } catch (err) {
    console.error('Error verifying arrival:', err);
    res.status(500).json({ error: 'Verification failed' });
  }
});

/**
 * Recall a customer (alert/visual flash)
 * POST /api/tokens/:tokenId/recall
 */
router.post('/:id/recall', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { counter } = req.body;
    let token;

    if (mongoose.Types.ObjectId.isValid(id)) {
      token = await Token.findById(id);
    } else {
      token = await Token.findOne({ tokenId: id }).sort({ issuedAt: -1 });
    }

    if (!token) return res.status(404).json({ error: 'Token not found' });

    // Broadcast recall signal specifically to the unique token room
    const io = req.app.get('io');
    if (io) {
      io.to(`token_${token._id.toString()}`).emit('token_recalled', { 
        tokenId: token.tokenId, 
        id: token._id.toString(), 
        counter 
      });
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('Error recalling token:', err);
    res.status(500).json({ error: 'Failed to recall token' });
  }
});

/**
 * Cancel/Delete a specific token (Revocation tool)
 * DELETE /api/tokens/:id
 */
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { uid, role } = req.user; // From authMiddleware
    let token;

    if (mongoose.Types.ObjectId.isValid(id)) {
      token = await Token.findById(id);
    } else {
      token = await Token.findOne({ tokenId: id }).sort({ issuedAt: -1 });
    }

    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    // Security Check: Only staff OR the owner of the token can delete it
    const tokenUserId = token.userId ? token.userId.toString() : null;
    const currentUid = uid ? uid.toString() : null;

    if (role !== 'Staff' && role !== 'Admin' && tokenUserId !== currentUid) {
      return res.status(403).json({ error: 'You are not authorized to cancel this token' });
    }

    const { orgId, depId } = token;
    await Token.findByIdAndDelete(token._id);

    // Broadcast to everyone that the queue has changed
    notifyQueueUpdate(req, orgId, depId);
    
    // Explicitly notify the user dashboard so it clears the cancelled token
    token.status = 'Complete'; // Mock complete to force dashboard clearance
    notifyTokenUpdate(req, token);

    res.json({ message: 'Token cancelled successfully' });
  } catch (err) {
    console.error('Error cancelling token:', err);
    res.status(500).json({ error: 'Failed to cancel token' });
  }
});

/**
 * Verify Uploaded Documents Status
 * PUT /api/tokens/:id/verify-docs
 */
router.put('/:id/verify-docs', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { id } = req.params;
    let token;

    if (mongoose.Types.ObjectId.isValid(id)) {
      token = await Token.findById(id);
    } else {
      token = await Token.findOne({ tokenId: id }).sort({ issuedAt: -1 });
    }

    if (!token) return res.status(404).json({ error: 'Token not found' });

    token.docsVerified = true;
    await token.save();

    // Broadcast update specifically to the token holder for instant badge feedback
    notifyTokenUpdate(req, token);
    notifyQueueUpdate(req, token.orgId.toString(), token.depId.toString());

    res.json({ message: 'Documents verified', token });
  } catch (err) {
    console.error('Error verifying docs:', err);
    res.status(500).json({ error: 'Failed to verify documents' });
  }
});

/**
 * Request Re-entry after a Missed Turn
 * POST /api/tokens/:id/reentry
 */
router.post('/:id/reentry', async (req, res) => {
  try {
    const { id } = req.params;
    let token = await Token.findById(id);
    
    if (!token) {
      // Try by legacy tokenId
      token = await Token.findOne({ tokenId: id }).sort({ issuedAt: -1 });
    }

    if (!token) return res.status(404).json({ error: 'Token not found' });
    
    // Smart Expiration Check: Allow re-entry if token is 'Missed' OR it's a 'Next' token that expired (> 60s)
    const now = new Date();
    const isExpiredNext = token.status === 'Next' && !token.isVerified && (now - new Date(token.calledAt || token.issuedAt)) > 60000;

    if (token.status !== 'Missed' && !isExpiredNext) {
      return res.status(400).json({ error: 'Only missed tokens can request re-entry' });
    }

    // 1. Find the current #1 person in the queue (Waiting or Next) - EXCLUDING ourselves
    const queueLeader = await Token.aggregate([
      { 
        $match: { 
          _id: { $ne: token._id }, 
          orgId: token.orgId.toString(), 
          depId: token.depId.toString(), 
          status: { $in: ['Waiting', 'Next'] } 
        } 
      },
      {
        $addFields: {
          priorityScore: {
            $switch: {
              branches: [
                { case: { $eq: ['$status', 'Next'] }, then: 10 },
                { case: { $eq: ['$priority', 'Emergency'] }, then: 3 },
                { case: { $eq: ['$priority', 'VIP'] }, then: 2 }
              ],
              default: 1
            }
          }
        }
      },
      { $sort: { priorityScore: -1, issuedAt: 1 } },
      { $limit: 1 }
    ]);

    // 2. Mark as reentry and put back in Waiting status
    token.status = 'Waiting';
    token.isReentry = true;
    token.calledAt = null; // Clear previous timer
    
    // 3. Mathematical Slotted Second: Place just after the leader
    if (queueLeader.length > 0 && queueLeader[0]._id.toString() !== token._id.toString()) {
      const leader = queueLeader[0];
      const leaderTime = new Date(leader.issuedAt);
      
      // Force them to be just behind the leader in time
      token.issuedAt = new Date(leaderTime.getTime() + 1); // Precision: 1ms behind #1
      
      // Mirror the leader's priority to ensure they stay in the same 'top' sorting group
      // This forces them to be #2 relative to the entire queue.
      token.priority = leader.priority;
    } else {
      token.issuedAt = new Date(); 
    }
    
    await token.save();

    // Broadcast updates
    notifyQueueUpdate(req, token.orgId.toString(), token.depId.toString());
    notifyTokenUpdate(req, token);

    res.json({ message: 'Re-entry successful. You are now priority in the queue.', token });
  } catch (err) {
    console.error('Error in re-entry:', err);
    res.status(500).json({ error: 'Re-entry failed' });
  }
});

/**
 * Submit Rating and Feedback for a completed service
 * POST /api/tokens/:id/rate
 */
router.post('/:id/rate', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, feedback } = req.body;
    const { uid } = req.user;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Valid rating (1-5) is required' });
    }

    const token = await Token.findById(id);
    if (!token) return res.status(404).json({ error: 'Token not found' });

    // Security Check: Only the user who owned the token can rate it
    if (token.userId && token.userId.toString() !== uid.toString()) {
      return res.status(403).json({ error: 'Unauthorized to rate this token' });
    }

    token.rating = rating;
    token.feedback = feedback || '';
    await token.save();

    res.json({ message: 'Feedback submitted successfully', token });
  } catch (err) {
    console.error('Error submitting rating:', err);
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

/**
 * Get Analytics Data for a specific department
 * GET /api/tokens/analytics/:depId
 */
router.get('/analytics/:depId', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { depId } = req.params;
    const { staffId } = req.query; // New: Optional personlized filter

    const query = { depId: depId };
    if (staffId) {
      query.servedBy = staffId;
    }

    // 1. Get rating distribution (for Pie Chart)
    const ratingDist = await Token.aggregate([
      { $match: { ...query, rating: { $ne: null } } },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    // 2. Get recent reviews (for the feed)
    const recentReviews = await Token.find({ 
      ...query, 
      rating: { $ne: null } 
    })
    .sort({ completedAt: -1 })
    .limit(10)
    .select('tokenId name service rating feedback completedAt servedBy');

    // 3. Overall stats
    const totalServed = await Token.countDocuments({ ...query, status: 'Complete' });
    const totalRated = await Token.countDocuments({ ...query, rating: { $ne: null } });
    
    // Calculate average rating
    const avgResult = await Token.aggregate([
      { $match: { ...query, rating: { $ne: null } } },
      { $group: { _id: null, avg: { $avg: "$rating" } } }
    ]);
    const avgRating = avgResult.length > 0 ? avgResult[0].avg.toFixed(1) : 0;

    res.json({
      ratingDist,
      recentReviews,
      stats: { totalServed, totalRated, avgRating },
      isPersonalized: !!staffId
    });
  } catch (err) {
    console.error('Analytics Fetch Error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

module.exports = router;
