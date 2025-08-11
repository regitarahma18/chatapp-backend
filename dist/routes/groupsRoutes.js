"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const groupsController_1 = require("../controllers/groupsController");
const router = (0, express_1.Router)();
router.get('/', authMiddleware_1.verifyToken, groupsController_1.fetchUserGroups);
exports.default = router;
