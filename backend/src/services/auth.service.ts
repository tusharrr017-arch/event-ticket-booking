import bcrypt from 'bcryptjs';
import { User } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/token';
import { LoginInput, RegisterInput } from '../validation/auth.schemas';
import { userRepository, UserRepository } from '../repositories/user.repository';

const SALT_ROUNDS = 10;

export type PublicUser = Pick<User, 'id' | 'name' | 'email' | 'role'>;

/** Strips sensitive fields before a user leaves the API. */
export function toPublicUser(user: User): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export function createAuthService(users: UserRepository = userRepository) {
  return {
    async register(input: RegisterInput): Promise<PublicUser> {
      const existing = await users.findByEmail(input.email);
      if (existing) {
        throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
      }

      const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
      // Role is never taken from the request: self-registration is always USER.
      const user = await users.create({ name: input.name, email: input.email, passwordHash });
      return toPublicUser(user);
    },

    async login(input: LoginInput): Promise<{ token: string; user: PublicUser }> {
      const user = await users.findByEmail(input.email);
      const passwordMatches = user ? await bcrypt.compare(input.password, user.passwordHash) : false;

      // Same error for unknown email and wrong password, so callers
      // cannot discover which emails are registered.
      if (!user || !passwordMatches) {
        throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
      }

      const token = signToken({ userId: user.id, role: user.role });
      return { token, user: toPublicUser(user) };
    },
  };
}

export const authService = createAuthService();
