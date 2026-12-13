import { Request, Response } from 'express';
import { registerSchema } from '../validation/auth.schemas';
import { authService } from '../services/auth.service';

export async function register(req: Request, res: Response) {
  const input = registerSchema.parse(req.body);
  const user = await authService.register(input);
  res.status(201).json({ user });
}
