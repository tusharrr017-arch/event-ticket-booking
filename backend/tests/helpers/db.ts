import prisma from '../../src/db/prisma';

// Clears every table between tests so each test is independent.
// Children first, so foreign keys are never violated.
export async function resetDatabase(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}

export { prisma };
