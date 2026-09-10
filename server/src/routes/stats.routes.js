import { Router } from 'express';
import { prisma } from '../config/db.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireAdmin);

/** Counts and recent activity for the dashboard landing page. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const now = new Date();

    const [
      projects, publishedProjects,
      blogs, publishedBlogs,
      jobs, publishedJobs, openJobs,
      enquiries, newEnquiries, recent,
    ] = await Promise.all([
      prisma.project.count(),
      prisma.project.count({ where: { status: 'published' } }),
      prisma.blog.count(),
      prisma.blog.count({ where: { status: 'published' } }),
      prisma.job.count(),
      prisma.job.count({ where: { status: 'published' } }),
      prisma.job.count({
        where: { status: 'published', OR: [{ closesAt: null }, { closesAt: { gte: now } }] },
      }),
      prisma.enquiry.count(),
      prisma.enquiry.count({ where: { status: 'new' } }),
      prisma.enquiry.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true, name: true, email: true, subject: true, source: true, status: true, createdAt: true,
        },
      }),
    ]);

    res.json({
      projects: { total: projects, published: publishedProjects, drafts: projects - publishedProjects },
      blogs: { total: blogs, published: publishedBlogs, drafts: blogs - publishedBlogs },
      jobs: { total: jobs, published: publishedJobs, open: openJobs, drafts: jobs - publishedJobs },
      enquiries: { total: enquiries, new: newEnquiries },
      recentEnquiries: recent,
    });
  }),
);

export default router;
