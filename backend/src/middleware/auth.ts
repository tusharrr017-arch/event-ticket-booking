import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { TokenPayload, verifyToken } from '../utils/token';

// Lets TypeScript know that authenticated requests carry the user.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

/** Requires a valid "Authorization: Bearer <token>" header. */
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'));
  }

  try {
    req.user = verifyToken(header.slice('Bearer '.length));
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Invalid or expired token'));
  }
}

/** Must run after requireAuth. Allows only ADMIN users. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'ADMIN') {
    return next(new AppError(403, 'FORBIDDEN', 'Admin access required'));
  }
  return next();
}
