"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const academicController_1 = require("../controllers/academicController");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = (0, express_1.Router)();
router.get('/fakultas', authMiddleware_1.verifyToken, academicController_1.getAllFakultas);
router.get('/fakultas/:fakultasId/prodi', authMiddleware_1.verifyToken, academicController_1.getProdiByFakultas);
exports.default = router;
