import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import fs from 'node:fs/promises';
import { createServer as createHttpServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import connectDB from './config/db.js';
import errorHandler from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import addressRoutes from './routes/addressRoutes.js';
import productRoutes from './routes/productRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import catalogAdminRoutes from './routes/catalogAdminRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminOrderRoutes from './routes/adminOrderRoutes.js';
import adminInventoryRoutes from './routes/adminInventoryRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import adminCouponRoutes from './routes/adminCouponRoutes.js';
import walletRoutes from './routes/walletRoutes.js';
import adminWalletRoutes from './routes/adminWalletRoutes.js';
const app = express();
app.set('trust proxy', 'loopback');
const jwtSecret = String(process.env.JWT_SECRET || '');
if (
  jwtSecret.length < 32 ||
  /(example|replace-with|change-me|secret123|your-|password)/i.test(jwtSecret)
) {
  throw new Error('Set JWT_SECRET to a random value of at least 32 characters in Backend/.env.');
}

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
const frontendDirectory = path.resolve(serverDirectory, '../Frontend');
const frontendBuildDirectory = path.join(frontendDirectory, 'dist');
const uploadsDirectory = path.resolve(serverDirectory, 'uploads');

app.use(cors({ origin: process.env.CLIENT_URL || false, credentials: true }));
app.use((req, res, next) => {
  res.setHeader(
    'Referrer-Policy',
    process.env.NODE_ENV === 'production'
      ? 'strict-origin-when-cross-origin'
      : 'no-referrer-when-downgrade',
  );
  next();
});
app.use(express.json());
app.use(cookieParser());
app.use('/uploads', express.static(uploadsDirectory));

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin', catalogAdminRoutes);
app.use('/api/admin/orders', adminOrderRoutes);
app.use('/api/admin/inventory', adminInventoryRoutes);
app.use('/api', reviewRoutes);
app.use('/api', contactRoutes);
app.use('/api', couponRoutes);
app.use('/api/admin', adminCouponRoutes);
app.use('/api/admin/wallet', adminWalletRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api', cartRoutes);

app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

const httpServer = createHttpServer(app);

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(frontendBuildDirectory));
  app.get('*', (req, res) => res.sendFile(path.join(frontendBuildDirectory, 'index.html')));
} else {
  const frontendRequire = createRequire(path.join(frontendDirectory, 'package.json'));
  const viteEntry = frontendRequire.resolve('vite');
  const { createServer: createViteServer } = await import(pathToFileURL(viteEntry));
  const vite = await createViteServer({
    root: frontendDirectory,
    configFile: path.join(frontendDirectory, 'vite.config.js'),
    server: { middlewareMode: { server: httpServer }, ws: { server: httpServer } },
    appType: 'custom',
  });

  app.use(vite.middlewares);
  app.use('*', async (req, res, next) => {
    try {
      const template = await fs.readFile(path.join(frontendDirectory, 'index.html'), 'utf8');
      const html = await vite.transformIndexHtml(req.originalUrl, template);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
    } catch (error) {
      vite.ssrFixStacktrace(error);
      next(error);
    }
  });
}

app.use(errorHandler);

connectDB()
  .then(() =>
    httpServer.listen(process.env.PORT, '127.0.0.1', () =>
      console.log(`Server on ${process.env.PORT}`),
    ),
  )
  .catch((err) => console.error('DB connection failed:', err.message));
