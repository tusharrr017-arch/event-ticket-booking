import { PrismaClient } from '@prisma/client';

// A single shared client keeps the number of open database connections low.
const prisma = new PrismaClient();

export default prisma;
