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
exports.fetchAllConversationsByUserId = void 0;
const db_1 = __importDefault(require("../models/db"));
const fetchAllConversationsByUserId = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    // let userId = null;
    // if(req.user){
    //     userId = req.user.id;
    // }
    let userId = null;
    // Pastikan req.user ada sebelum mencoba mengakses id
    if (req.user && req.user.id) {
        userId = req.user.id;
    }
    // --- TAMBAHKAN LOG INI UNTUK DEBUGGING ---
    console.log(`[ConversationsController] Attempting to fetch conversations for userId: ${userId}`);
    // Jika userId null, kita bisa langsung hentikan untuk menghindari query yang sia-sia
    if (!userId) {
        console.error("[ConversationsController] Error: userId is null. Cannot fetch conversations.");
        // Kirim array kosong agar Flutter menanganinya dengan benar
        return res.json([]);
    }
    try {
        const result = yield db_1.default.query(
        // `
        // SELECT c.id AS conversation_id,
        //     CASE 
        //         WHEN u1.id = $1 THEN u2.username
        //         ELSE u1.username
        //     END AS participant_name,
        //     c.content AS last_message
        //     c.created_at AS last_message_time
        // FROM conversations c
        // JOIN users u1 ON u1.id = c.participant_one
        // JOIN users u2 ON u2.id = c.participant_two
        // Where c.participant_one = $1 or c.participant_two = $1;
        // `,
        `
            SELECT c.id AS conversation_id,
                CASE 
                    WHEN u1.id = $1 THEN u2.username
                    ELSE u1.username
                END AS participant_name,
                m.content AS last_message,
                m.created_at AS last_message_time
            FROM conversations c
            LEFT JOIN users u1 ON u1.id = c.participant_one
            LEFT JOIN users u2 ON u2.id = c.participant_two
            LEFT JOIN LATERAL (
                SELECT content, created_at
                From messages
                Where conversation_id = c.id
                Order by created_at desc
                Limit 1
            ) m ON true
             Where c.participant_one = $1 or c.participant_two = $1
             Order by m.created_at DESC;
            `, [userId]);
        //console.log(result.rows);
        //     res.json(result.rows);
        // }
        // catch(e){
        //     res.status(500).json({error: 'Failed to fetch conversations'})
        console.log(`[ConversationsController] Simplified query successful. Found ${result.rows.length} conversations.`);
        res.json(result.rows);
    }
    catch (e) {
        console.error("[ConversationsController] FATAL: Database query failed:", e);
        res.status(500).json({ error: 'Failed to fetch conversations' });
    }
});
exports.fetchAllConversationsByUserId = fetchAllConversationsByUserId;
