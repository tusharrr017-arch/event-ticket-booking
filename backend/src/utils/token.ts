import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';

export interface TokenPayload {
  userId: number;
  role: Role;
}

const EXPIRES_IN = '1d';

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
}

/** Signs a JWT with the user id as the standard "sub" claim plus the role. */
export function signToken({ userId, role }: TokenPayload): string {
  return jwt.sign({ role }, getSecret(), { subject: String(userId), expiresIn: EXPIRES_IN });
}

/** Verifies a JWT and returns its payload; throws if invalid or expired. */
export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, getSecret()) as jwt.JwtPayload;
  return { userId: Number(decoded.sub), role: decoded.role as Role };
}
