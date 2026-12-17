import crypto from 'node:crypto';
import express from 'express';
import { User } from '../models/User.js';
import {
  hashPassword,
  verifyPassword,
  signToken,
} from '../services/authService.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { sendPasswordResetOtpEmail } from '../services/emailService.js';

const router = express.Router();

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

// Login with username (or email) + password
router.post('/login', async (req, res, next) => {
  try {
    const identifier = (req.body.username || req.body.email || '')
      .trim()
      .toLowerCase();
    const { password } = req.body;

    if (!identifier || !password) {
      return res
        .status(400)
        .json({ error: 'Username and password are required.' });
    }

    const user = await User.findOne({
      $or: [{ username: identifier }, { email: identifier }],
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const token = signToken({
      id: String(user._id),
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Current user profile
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).select(
    'name username email role'
  );
  if (!user) {
    return res.status(401).json({ error: 'User not found.' });
  }
  res.json({
    user: {
      id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
    },
  });
});

// Update username / name / email from Settings
router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const { username, name, email } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    if (username !== undefined) {
      const cleanUsername = username.trim().toLowerCase();
      if (cleanUsername.length < 3) {
        return res
          .status(400)
          .json({ error: 'Username must be at least 3 characters.' });
      }
      const exists = await User.findOne({
        username: cleanUsername,
        _id: { $ne: user._id },
      });
      if (exists) {
        return res.status(409).json({ error: 'Username is already taken.' });
      }
      user.username = cleanUsername;
    }

    if (name !== undefined && name.trim()) {
      user.name = name.trim();
    }

    if (email !== undefined && email.trim()) {
      const cleanEmail = email.trim().toLowerCase();
      const exists = await User.findOne({
        email: cleanEmail,
        _id: { $ne: user._id },
      });
      if (exists) {
        return res.status(409).json({ error: 'Email is already in use.' });
      }
      user.email = cleanEmail;
    }

    await user.save();

    const token = signToken({
      id: String(user._id),
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
    });

    res.json({
      message: 'Account details updated successfully.',
      token,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Change password (when logged in)
router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        error: 'New password must be at least 6 characters.',
      });
    }

    const user = await User.findById(req.user.id);
    if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    user.passwordHash = hashPassword(newPassword);
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// Forgot password: only send 6-digit OTP if entered email matches ADMIN_EMAIL in env
router.post('/forgot-password', async (req, res, next) => {
  try {
    const enteredEmail = (req.body.email || '').trim().toLowerCase();
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

    if (!enteredEmail) {
      return res.status(400).json({ error: 'Please enter the admin email address.' });
    }
    if (!adminEmail) {
      return res.status(500).json({
        error: 'ADMIN_EMAIL is not configured in server environment variables.',
      });
    }
    if (enteredEmail !== adminEmail) {
      return res.status(403).json({
        error: 'Entered email does not match the configured admin email.',
      });
    }

    const user = await User.findOne({ email: adminEmail }) || (await User.findOne());
    if (!user) {
      return res.status(404).json({ error: 'Admin account not found.' });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    user.resetOtpHash = hashOtp(otp);
    user.resetOtpExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
    await user.save();

    await sendPasswordResetOtpEmail({
      toEmail: adminEmail,
      username: user.username,
      otp,
    });

    res.json({
      message: `Password reset OTP sent to ${adminEmail}.`,
      email: adminEmail,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Reset password using OTP
router.post('/reset-password', async (req, res, next) => {
  try {
    const enteredEmail = (req.body.email || '').trim().toLowerCase();
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const { otp, newPassword } = req.body;

    if (!enteredEmail || !otp || !newPassword) {
      return res
        .status(400)
        .json({ error: 'Email, OTP, and new password are required.' });
    }
    if (adminEmail && enteredEmail !== adminEmail) {
      return res.status(403).json({
        error: 'Entered email does not match the configured admin email.',
      });
    }
    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ error: 'New password must be at least 6 characters.' });
    }

    const user = await User.findOne({ email: enteredEmail }) || (await User.findOne());

    if (
      !user ||
      !user.resetOtpHash ||
      !user.resetOtpExpires ||
      user.resetOtpExpires < new Date()
    ) {
      return res
        .status(400)
        .json({ error: 'OTP is invalid or has expired. Please request a new one.' });
    }

    if (hashOtp(otp.trim()) !== user.resetOtpHash) {
      return res.status(400).json({ error: 'Incorrect OTP.' });
    }

    user.passwordHash = hashPassword(newPassword);
    user.resetOtpHash = null;
    user.resetOtpExpires = null;
    await user.save();

    res.json({ message: 'Password reset successful. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

export default router;
