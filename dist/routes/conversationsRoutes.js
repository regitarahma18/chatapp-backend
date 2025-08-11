"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const conversationsController_1 = require("../controllers/conversationsController");
const router = (0, express_1.Router)();
router.get('/', authMiddleware_1.verifyToken, conversationsController_1.fetchAllConversationsByUserId);
exports.default = router;
