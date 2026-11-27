import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { getUserProgress, getLeaderboard } from '../controllers/userController.js';
import { getPacoBoardAnalytics } from '../controllers/analyticsController.js';

const router = express.Router();

// ✅ Get user's gamification progress
router.get('/user/progress', protect, getUserProgress);

// ✅ Get global leaderboard
router.get('/user/leaderboard', protect, getLeaderboard);

// ✅ Get PacoBoard analytics
router.get('/user/pacoboard-analytics', protect, getPacoBoardAnalytics);

export default router;