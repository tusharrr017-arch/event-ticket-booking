import { Prisma, User } from '@prisma/client';
import prisma from '../db/prisma';

export const userRepository = {
  findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  },

  create(data: Prisma.UserCreateInput): Promise<User> {
    return prisma.user.create({ data });
  },
};

export type UserRepository = typeof userRepository;
