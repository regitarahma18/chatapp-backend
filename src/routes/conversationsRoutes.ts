import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { fetchAllConversationsByUserId, findOrCreateConversation } from '../controllers/conversationsController';

const router = Router();

router.get('/', verifyToken, fetchAllConversationsByUserId);
router.post('/findOrCreate', verifyToken, findOrCreateConversation);

export default router;