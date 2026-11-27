import express from 'express';
import { protect } from '../middleware/auth.js';
import { getDashboardStats, getPacoBoardAnalytics } from '../controllers/analyticsController.js';

const router = express.Router();

router.get('/dashboard', protect, getDashboardStats);
router.get('/pacoboard', protect, getPacoBoardAnalytics);

export default router;