import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import { env, isProd } from './config/env.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import { notFound, errorHandler } from './middleware/errors.js';

import authRoutes from './routes/auth.routes.js';
import statsRoutes from './routes/stats.routes.js';
import { publicSlides, adminSlides } from './routes/slides.routes.js';
import { publicServices, adminServices } from './routes/services.routes.js';
import { publicDocuments, adminDocuments } from './routes/documents.routes.js';
import { publicClients, adminClients } from './routes/clients.routes.js';
import uploadRoutes from './routes/uploads.routes.js';
import { publicProjects, adminProjects } from './routes/projects.routes.js';
import { publicBlogs, adminBlogs } from './routes/blogs.routes.js';
import { publicJobs, adminJobs } from './routes/jobs.routes.js';
import { publicEnquiries, adminEnquiries } from './routes/enquiries.routes.js';

export function createApp() {
  const app = express();

  // Behind a proxy in production so express-rate-limit and secure cookies see the real client.
  if (isProd) app.set('trust proxy', 1);

  app.use(
    helmet({
      // Images live on the API origin but render on the client origin in dev.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: env.clientOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(morgan(isProd ? 'combined' : 'dev'));

  // An uploaded SVG can carry script. Served with a sandboxing policy, one
  // opened directly from /uploads can draw itself but never run code here.
  // Only SVGs: the same policy would stop a browser's PDF viewer opening the
  // brochure, and raster images cannot carry script.
  app.use('/uploads', express.static(UPLOAD_DIR, {
    maxAge: '7d',
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (filePath.toLowerCase().endsWith('.svg')) {
        res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox");
      }
    },
  }));

  // Says the API is up and nothing else: no environment, versions or config.
  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.use('/api/auth', authRoutes);
  app.use('/api/projects', publicProjects);
  app.use('/api/blogs', publicBlogs);
  app.use('/api/jobs', publicJobs);
  app.use('/api/enquiries', publicEnquiries);
  app.use('/api/slides', publicSlides);
  app.use('/api/services', publicServices);
  app.use('/api/documents', publicDocuments);
  app.use('/api/clients', publicClients);

  app.use('/api/admin/stats', statsRoutes);
  app.use('/api/admin/projects', adminProjects);
  app.use('/api/admin/blogs', adminBlogs);
  app.use('/api/admin/jobs', adminJobs);
  app.use('/api/admin/enquiries', adminEnquiries);
  app.use('/api/admin/slides', adminSlides);
  app.use('/api/admin/services', adminServices);
  app.use('/api/admin/documents', adminDocuments);
  app.use('/api/admin/clients', adminClients);
  app.use('/api/admin/uploads', uploadRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
