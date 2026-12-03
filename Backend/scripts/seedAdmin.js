import 'dotenv/config';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db.js';
import User from '../models/User.js';

const EMAIL = process.env.ADMIN_EMAIL;
const PASSWORD = process.env.ADMIN_PASSWORD;

try {
  if (!EMAIL || !PASSWORD || PASSWORD.length < 12) {
    throw new Error(
      'Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in Backend/.env first',
    );
  }

  await connectDB();
  const exists = await User.findOne({ email: EMAIL });
  if (exists) {
    console.log('Admin already exists:', EMAIL);
  } else {
    await User.create({
      name: 'Admin',
      email: EMAIL,
      password: await bcrypt.hash(PASSWORD, 12),
      role: 'admin',
    });
    console.log(`Admin created -> ${EMAIL}`);
  }
  process.exit(0);
} catch (e) {
  console.error('FAILED:', e.message);
  process.exit(1);
}
