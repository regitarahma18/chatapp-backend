import { fetchAllMessagesByConversationId, fetchAllMessagesByGroupId } from "../controllers/messagesController";
import { Router } from "express";
import { verifyToken } from "../middlewares/authMiddleware";

const router = Router();

// Ganti nama route lama agar lebih spesifik
router.get('/private/:conversationId', verifyToken, fetchAllMessagesByConversationId);
router.get('/group/:groupId', verifyToken, fetchAllMessagesByGroupId);

export default router;

