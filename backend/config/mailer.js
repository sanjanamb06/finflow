const nodemailer = require('nodemailer');
const dotenv     = require('dotenv');

dotenv.config();

// Create reusable SMTP transporter
const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST,
  port:   parseInt(process.env.EMAIL_PORT, 10),
  secure: process.env.EMAIL_SECURE === 'true', // true for port 465, false for 587
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Send an email — fails silently so email errors never break core transactions
 * @param {string} to
 * @param {string} subject
 * @param {string} html
 */
const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from:    process.env.EMAIL_FROM,
      to,
      subject,
      html,
    });
    console.log(`[mailer] Email sent to ${to} — "${subject}"`);
  } catch (err) {
    console.error(`[mailer] Failed to send email to ${to}:`, err.message);
    // Never throw — email failures must not break financial operations
  }
};

module.exports = { sendEmail };
