import { PrismaClient } from '@prisma/client';
import { isProd } from './env.js';

export const prisma = new PrismaClient({
  log: isProd ? ['warn', 'error'] : ['warn', 'error'],
});

export async function connectDb() {
  await prisma.$connect();
  const [{ db }] = await prisma.$queryRaw`SELECT DATABASE() AS db`;
  console.log(`[db] connected to MySQL database "${db}"`);
}

export async function disconnectDb() {
  await prisma.$disconnect();
}
