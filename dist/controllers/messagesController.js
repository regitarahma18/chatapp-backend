"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveGroupMessage = exports.savePrivateMessage = exports.fetchAllMessagesByGroupId = exports.fetchAllMessagesByConversationId = void 0;
const db_1 = __importDefault(require("../models/db"));
const fetchAllMessagesByConversationId = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { conversationId } = req.params;
    try {
        const result = yield db_1.default.query(`
            SELECT m.id, m.content, m.sender_id, m.conversation_id, m.created_at
            From messages m
            Where m.conversation_id = $1
            Order by m.created_at ASC;
            `, [conversationId]);
        res.json(result.rows);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
});
exports.fetchAllMessagesByConversationId = fetchAllMessagesByConversationId;
const fetchAllMessagesByGroupId = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { groupId } = req.params;
    try {
        const result = yield db_1.default.query(`SELECT m.id, m.content, m.sender_id, m.group_id, m.created_at, u.username as sender_name
             FROM messages m
             JOIN users u ON u.id = m.sender_id
             WHERE m.group_id = $1
             ORDER BY m.created_at ASC;`, [groupId]);
        res.json(result.rows);
    }
    catch (err) {
        console.error("Error fetching group messages:", err);
        res.status(500).json({ error: 'Failed to fetch group messages' });
    }
});
exports.fetchAllMessagesByGroupId = fetchAllMessagesByGroupId;
// Menyimpan pesan PRIBADI (diganti nama dari saveMessage)
const savePrivateMessage = (conversationId, senderId, content) => __awaiter(void 0, void 0, void 0, function* () {
    const result = yield db_1.default.query(`INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, $2, $3) RETURNING *;`, [conversationId, senderId, content]);
    return result.rows[0];
});
exports.savePrivateMessage = savePrivateMessage;
// Menyimpan pesan GRUP
const saveGroupMessage = (groupId, senderId, content) => __awaiter(void 0, void 0, void 0, function* () {
    const result = yield db_1.default.query(`INSERT INTO messages (group_id, sender_id, content) VALUES ($1, $2, $3) RETURNING *;`, [groupId, senderId, content]);
    return result.rows[0];
});
exports.saveGroupMessage = saveGroupMessage;
