import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { connectDB } from './config/db.js';
import settingsRoutes from './routes/settingsRoutes.js';
import dealerRoutes from './routes/dealerRoutes.js';
import itemRoutes from './routes/itemRoutes.js';
import invoiceRoutes from './routes/invoiceRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { requireAuth } from './middleware/authMiddleware.js';
import { User } from './models/User.js';
import { hashPassword } from './services/authService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(rootDir, '.env') });

const app = express();
const PORT = Number(process.env.PORT || 5001);

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);
app.use(compression());
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Health check for Render
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/settings', requireAuth, settingsRoutes);
app.use('/api/dealers', requireAuth, dealerRoutes);
app.use('/api/items', requireAuth, itemRoutes);
app.use('/api/invoices', requireAuth, invoiceRoutes);
app.use('/api/stats', requireAuth, statsRoutes);

// Serve built React frontend in production
const clientDistPath = path.join(rootDir, 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API route not found' });
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: messages.join(', ') });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Duplicate entry detected' });
  }
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

async function ensureAdminUser() {
  const envUsername = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const envEmail = (process.env.ADMIN_EMAIL || 'admin@example.com').trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD || '';

  const users = await User.find();
  if (users.length === 0) {
    if (envPassword) {
      await User.create({
        name: envUsername,
        username: envUsername,
        email: envEmail,
        passwordHash: hashPassword(envPassword),
        role: 'admin',
      });
      console.log(`Seeded default admin user (${envUsername}) from environment.`);
    }
    return;
  }

  // Backfill username for any legacy user created before username field existed
  for (const u of users) {
    if (!u.username) {
      u.username = envUsername || u.email.split('@')[0];
      await u.save();
      console.log(`Backfilled username '${u.username}' for existing user ${u.email}.`);
    }
  }
}

connectDB()
  .then(async () => {
    await ensureAdminUser();
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
