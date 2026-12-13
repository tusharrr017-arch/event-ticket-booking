import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as authController from '../controllers/auth.controller';

const router = Router();

router.post('/register', asyncHandler(authController.register));

export default router;
