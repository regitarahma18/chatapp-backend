import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { fetchUserGroups, fetchGroupMembers } from '../controllers/groupsController';

const router = Router();

router.get('/', verifyToken, fetchUserGroups);
router.get('/:groupId/members', verifyToken, fetchGroupMembers);
//router.post('/create-channel', verifyToken, createChannel);

export default router;
