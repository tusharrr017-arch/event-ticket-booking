import { Role } from '@prisma/client';
import { prisma } from './db';
import { signToken } from '../../src/utils/token';

let counter = 0;

/** Creates a user directly in the database and returns a Bearer header for them. */
export async function createUserWithToken(role: Role = 'USER') {
  counter += 1;
  const user = await prisma.user.create({
    data: { name: `${role} ${counter}`, email: `${role.toLowerCase()}${counter}@example.com`, passwordHash: 'x', role },
  });
  return { user, auth: `Bearer ${signToken({ userId: user.id, role: user.role })}` };
}
