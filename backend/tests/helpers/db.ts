import prisma from '../../src/db/prisma';

// Empties every table between tests so each test is independent.
// One TRUNCATE is far faster than several deletes against a remote database.
export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "Booking", "Event", "User" RESTART IDENTITY CASCADE');
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}

export { prisma };
