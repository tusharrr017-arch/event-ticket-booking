import prisma from '../../src/db/prisma';

// Clears every table between tests so each test is independent.
export async function resetDatabase(): Promise<void> {
  await prisma.user.deleteMany();
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}

export { prisma };
