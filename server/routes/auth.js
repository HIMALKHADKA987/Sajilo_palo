const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const nodemailer = require('nodemailer');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

// --- Email Configuration ---
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Warm up the transporter on startup
transporter.verify((error, success) => {
  if (error) {
    console.error('📧 Email Transporter Error:', error.message);
  } else {
    console.log('📧 Email Server is ready to deliver codes!');
  }
});

function signToken(user) {
  return jwt.sign({
    uid: user._id.toString(),
    email: user.email,
    role: user.role,
    orgId: user.orgId,
    depId: user.depId,
    lastAssignedCounter: user.lastAssignedCounter
  }, JWT_SECRET, { expiresIn: '7d' });
}

const { authMiddleware } = require('../middleware/auth');

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields are required' });
    
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ error: 'Email already registered' });
    
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Create unverified user
    const user = await User.create({ 
      name, 
      email, 
      passwordHash, 
      role: 'User',
      isVerified: false,
      verificationOTP: otp,
      otpExpires
    });

    // Send Email
    const mailOptions = {
      from: `"Sajilo Pālo Support" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Verify your Sajilo Pālo Account',
      html: `
        <div style="font-family: sans-serif; padding: 20px; color: #1e293b;">
          <h2 style="color: #0f766e;">Welcome to Sajilo Pālo!</h2>
          <p>Thank you for joining our queue management platform. Please use the code below to verify your email address:</p>
          <div style="background: #f1f5f9; padding: 15px; border-radius: 8px; font-size: 24px; font-weight: bold; letter-spacing: 5px; text-align: center; margin: 20px 0;">
            ${otp}
          </div>
          <p>This code will expire in 10 minutes. If you did not sign up for this account, please ignore this email.</p>
          <br/>
          <p>Best regards,<br/>The Sajilo Pālo Team</p>
        </div>
      `
    };

    // Send Email (Non-blocking background task for zero registration lag)
    transporter.sendMail(mailOptions).then(info => {
      console.log(`📧 OTP delivered to ${email}: ${info.messageId}`);
    }).catch(err => {
      console.error(`📧 OTP Delivery Failed for ${email}:`, err.message);
    });

    return res.status(201).json({
      message: 'Registration successful. Please check your email for the verification code.',
      email: user.email
    });
  } catch (e) {
    console.error('Registration/Email Error:', e);
    return res.status(500).json({ error: 'Server error during registration' });
  }
});

router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ error: 'Email and OTP are required' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (user.isVerified) return res.status(400).json({ error: 'Account already verified' });

    if (user.verificationOTP !== otp) return res.status(400).json({ error: 'Invalid verification code' });

    if (new Date() > user.otpExpires) return res.status(400).json({ error: 'Verification code has expired' });

    user.isVerified = true;
    user.verificationOTP = undefined;
    user.otpExpires = undefined;
    await user.save();

    const token = signToken(user);
    return res.json({
      message: 'Account verified successfully',
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Verification failed' });
  }
});

router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.verificationOTP = otp;
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await transporter.sendMail({
      from: `"Sajilo Pālo Support" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'New Verification Code - Sajilo Pālo',
      html: `<p>Your new verification code is: <strong>${otp}</strong>. It expires in 10 minutes.</p>`
    });

    return res.json({ message: 'New code sent to your email' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Failed to resend code' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });
    
    // Check verification status (Bypass for Admin)
    if (!user.isVerified && user.role !== 'Admin') {
      return res.status(403).json({ 
        error: 'Please verify your email before logging in.',
        unverified: true,
        email: user.email
      });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' });
    
    const token = signToken(user);
    return res.json({
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, orgId: user.orgId, depId: user.depId, lastAssignedCounter: user.lastAssignedCounter }
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.uid).select('name email role orgId depId lastAssignedCounter');
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, orgId: user.orgId, depId: user.depId, lastAssignedCounter: user.lastAssignedCounter }
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
});

/**
 * Update User Profile
 * PUT /api/auth/profile
 */
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, bio, avatarUrl, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.uid);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Update basic info
    if (name) user.name = name;
    if (typeof bio !== 'undefined') user.bio = bio;
    if (avatarUrl) user.avatarUrl = avatarUrl;

    // Handle password change if requested
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password required to set new password' });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Incorrect current password' });
      }
      user.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        bio: user.bio,
        avatarUrl: user.avatarUrl
      }
    });
  } catch (e) {
    console.error('Profile update error:', e);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.post('/forgot', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });
    const user = await User.findOne({ email });
    if (!user) return res.status(200).json({ ok: true, message: 'If the email exists, a reset link has been sent' });
    const token = crypto.randomBytes(20).toString('hex');
    const expires = new Date(Date.now() + 1000 * 60 * 30); // 30 minutes
    user.passwordResetToken = token;
    user.passwordResetExpires = expires;
    await user.save();
    // TODO: send email containing the reset link
    return res.json({ ok: true, message: 'Reset link generated', devToken: token });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
});

router.post('/reset', async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ error: 'Token and new password are required' });
    const user = await User.findOne({ passwordResetToken: token, passwordResetExpires: { $gt: new Date() } });
    if (!user) return res.status(400).json({ error: 'Invalid or expired reset token' });
    user.passwordHash = await bcrypt.hash(password, 10);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    return res.json({ ok: true, message: 'Password reset successful' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
});

router.put('/counter', authMiddleware, async (req, res) => {
  try {
    const { counter } = req.body;
    if (!counter) return res.status(400).json({ error: 'Counter is required' });
    
    await User.findByIdAndUpdate(req.user.uid, { lastAssignedCounter: counter });
    return res.json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;