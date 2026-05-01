const { PrismaClient } = require('@prisma/client');

// Singleton pattern — prevents exhausting DB connections in serverless
const globalForPrisma = globalThis;

const prisma = globalForPrisma.prisma ?? new PrismaClient();
globalForPrisma.prisma = prisma;

module.exports = prisma;
