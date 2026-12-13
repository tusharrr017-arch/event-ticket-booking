import { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Express 4 does not catch errors thrown in async handlers.
 * This wrapper forwards them to the error-handling middleware.
 */
export const asyncHandler =
  (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    handler(req, res, next).catch(next);
  };
