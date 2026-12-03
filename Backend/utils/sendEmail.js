import nodemailer from 'nodemailer';
import ApiError from './ApiError.js';

let transporter;

const getTransporter = () => {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_SECURE, EMAIL_SERVICE, EMAIL_USER, EMAIL_PASS } =
    process.env;

  const sampleCredentials =
    /your-gmail-address|your-16-character|placeholder|example|replace-with|change-me/i;
  if (
    !EMAIL_USER ||
    !EMAIL_PASS ||
    sampleCredentials.test(EMAIL_USER) ||
    sampleCredentials.test(EMAIL_PASS)
  ) {
    throw new ApiError(
      503,
      'Email delivery is not configured. Add a real sender email and app password to Backend/.env.',
    );
  }

  if (!transporter) {
    const isGmail =
      EMAIL_HOST?.toLowerCase().includes('gmail.com') || EMAIL_SERVICE?.toLowerCase() === 'gmail';
    const password = isGmail ? EMAIL_PASS.replace(/\s/g, '') : EMAIL_PASS.trim();
    const auth = { user: EMAIL_USER.trim(), pass: password };
    if (EMAIL_HOST) {
      const port = Number(EMAIL_PORT || 465);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new ApiError(
          503,
          'Email delivery settings are invalid. Check EMAIL_PORT in Backend/.env.',
        );
      }
      transporter = nodemailer.createTransport({
        host: EMAIL_HOST.trim(),
        port,
        secure: String(EMAIL_SECURE || port === 465).toLowerCase() === 'true',
        auth,
      });
    } else if (EMAIL_SERVICE) {
      transporter = nodemailer.createTransport({ service: EMAIL_SERVICE.trim(), auth });
    } else {
      throw new ApiError(
        503,
        'Email delivery is not configured. Add EMAIL_HOST or EMAIL_SERVICE to Backend/.env.',
      );
    }
  }
  return transporter;
};

const sendEmail = async (to, subject, text, { replyTo } = {}) => {
  const t = getTransporter();
  const from = process.env.EMAIL_FROM?.trim() || process.env.EMAIL_USER.trim();
  try {
    await t.sendMail({ from, to, subject, text, ...(replyTo ? { replyTo } : {}) });
  } catch (error) {
    // Keep SMTP credentials and recipient data out of logs and API responses.
    console.error('Email delivery failed:', error.code || error.name || 'SMTP error');
    throw new ApiError(
      503,
      'Could not send the email. Check the SMTP settings and app password in Backend/.env.',
    );
  }
};

export default sendEmail;
