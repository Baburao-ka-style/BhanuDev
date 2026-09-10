import { prisma, disconnectDb } from '../config/db.js';

/** Ad-hoc connectivity check: lists tables and row counts. */
const tables = await prisma.$queryRaw`
  SELECT TABLE_NAME AS t
  FROM information_schema.tables
  WHERE TABLE_SCHEMA = DATABASE()
  ORDER BY TABLE_NAME
`;

console.log('tables:', tables.map((r) => r.t).join(', '));
console.log(
  'rows -> users:', await prisma.user.count(),
  '| projects:', await prisma.project.count(),
  '| blogs:', await prisma.blog.count(),
  '| jobs:', await prisma.job.count(),
  '| enquiries:', await prisma.enquiry.count(),
);

await disconnectDb();
