import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import sendEmail from '../utils/sendEmail.js';

const topics = {
  product: 'Product advice',
  order: 'Order and delivery',
  payment: 'Payment help',
  returns: 'Returns and cancellations',
  technical: 'Technical support',
  other: 'Other question',
};

export const submitContactMessage = asyncHandler(async (req, res) => {
  const { name, email, topic, orderNumber = '', message } = req.body;
  const destination = process.env.SUPPORT_EMAIL || process.env.EMAIL_USER;

  if (!destination) {
    throw new ApiError(
      503,
      'Contact email is not configured. Add SUPPORT_EMAIL or EMAIL_USER in Backend/.env.',
    );
  }

  const subject = `SecureLens contact request: ${topics[topic]}`;
  const text = [
    'A customer sent a message from the SecureLens Contact Us page.',
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `Topic: ${topics[topic]}`,
    `Order number: ${orderNumber || 'Not provided'}`,
    '',
    'Message:',
    message,
  ].join('\n');

  await sendEmail(destination, subject, text, { replyTo: email });

  res.status(202).json({
    success: true,
    message: 'Your message has been sent. The SecureLens team will reply to your email.',
  });
});
