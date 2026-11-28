import crypto from 'crypto';
import User from '../models/User.js';
import PasswordReset from '../models/PasswordReset.js';
import { AppError } from '../utils/helpers.js';
import { sendEmail, passwordResetEmail, isEmailConfigured, resetTransporter } from '../utils/sendEmail.js';
import { config } from '../config/env.js';

const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

export const forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(200).json({ success: true, message: 'If an account exists with this email, you will receive a password reset OTP.' });
    }

    const otp = await PasswordReset.createOTP(user.email);
    let sent = false;
    if (isEmailConfigured()) {
      try {
        await sendEmail({
          to: user.email,
          subject: `${otp} is your Raasta password reset code`,
          html: passwordResetEmail(user.name, otp),
        });
        sent = true;
      } catch (err) {
        console.error('[forgot-password] email failed:', err.message);
        resetTransporter();
      }
    }

    if (!sent && config.nodeEnv === 'production') {
      return next(new AppError('Email service is temporarily unavailable. Please try again later.', 503));
    }

    res.status(200).json({
      success: true,
      message: 'If an account exists with this email, you will receive a password reset OTP.',
      ...(config.nodeEnv !== 'production' && !sent && { otp }),
    });
  } catch (error) { next(error); }
};

export const verifyResetOTP = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const otp = String(req.body.otp || '').replace(/\D/g, '');
    const record = await PasswordReset.verifyOTP(email, otp);
    if (!record) return next(new AppError('Invalid or expired OTP', 400));

    const resetToken = crypto.randomBytes(32).toString('hex');
    await User.findOneAndUpdate(
      { email },
      { passwordResetToken: hashToken(resetToken), passwordResetExpires: new Date(Date.now() + 15 * 60 * 1000) }
    );
    res.status(200).json({ success: true, message: 'OTP verified', data: { resetToken } });
  } catch (error) { next(error); }
};

export const resetPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const { resetToken, newPassword } = req.body;
    const user = await User.findOne({
      email,
      passwordResetToken: hashToken(resetToken),
      passwordResetExpires: { $gt: new Date() },
    }).select('+password');
    if (!user) return next(new AppError('Invalid or expired reset token', 400));

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshToken = null;
    await user.save();
    res.status(200).json({ success: true, message: 'Password reset successful' });
  } catch (error) { next(error); }
};
