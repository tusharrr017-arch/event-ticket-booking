import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import * as eventController from '../controllers/event.controller';

const router = Router();

// Every event endpoint requires a logged-in user.
router.use(requireAuth);

router.get('/', asyncHandler(eventController.list));
router.get('/search', asyncHandler(eventController.search));
router.post('/', requireAdmin, asyncHandler(eventController.create));
router.put('/:id', requireAdmin, asyncHandler(eventController.update));
router.delete('/:id', requireAdmin, asyncHandler(eventController.remove));

export default router;
