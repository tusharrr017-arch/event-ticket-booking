import { Request, Response } from 'express';
import { loginSchema, registerSchema } from '../validation/auth.schemas';
import { authService } from '../services/auth.service';

export async function register(req: Request, res: Response) {
  const input = registerSchema.parse(req.body);
  const user = await authService.register(input);
  res.status(201).json({ user });
}

export async function login(req: Request, res: Response) {
  const input = loginSchema.parse(req.body);
  const result = await authService.login(input);
  res.status(200).json(result);
}
