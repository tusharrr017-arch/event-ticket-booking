import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import * as bookingController from '../controllers/booking.controller';

const router = Router();

router.use(requireAuth);

router.get('/me', asyncHandler(bookingController.listMine));
router.post('/:id/cancel', asyncHandler(bookingController.cancel));

export default router;
