"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const messagesController_1 = require("../controllers/messagesController");
const express_1 = require("express");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = (0, express_1.Router)();
// Ganti nama route lama agar lebih spesifik
router.get('/private/:conversationId', authMiddleware_1.verifyToken, messagesController_1.fetchAllMessagesByConversationId);
router.get('/group/:groupId', authMiddleware_1.verifyToken, messagesController_1.fetchAllMessagesByGroupId);
exports.default = router;
