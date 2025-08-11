import pool from "../models/db";
import { Request, Response } from "express";

export const fetchAllConversationsByUserId = async (req: Request, res: Response) => {
    // let userId = null;
    // if(req.user){
    //     userId = req.user.id;
    // }
        let userId = null;
    // Pastikan req.user ada sebelum mencoba mengakses id
    if(req.user && req.user.id){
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
    

    try{
        const result = await pool.query(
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
            `,
            [userId]
        );

    //console.log(result.rows);
    //     res.json(result.rows);
    // }
    // catch(e){
    //     res.status(500).json({error: 'Failed to fetch conversations'})

            console.log(`[ConversationsController] Simplified query successful. Found ${result.rows.length} conversations.`);
        res.json(result.rows);
    }
    catch(e){
        console.error("[ConversationsController] FATAL: Database query failed:", e);
        res.status(500).json({error: 'Failed to fetch conversations'})
    }
    
}
export const findOrCreateConversation = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { contactId } = req.body;

    if (!userId || !contactId) {
        return res.status(400).json({ error: 'User ID and Contact ID are required.' });
    }

    try {
        // 1. Coba cari percakapan yang sudah ada dengan kedua kemungkinan urutan
        let conversation = await pool.query(
            `SELECT id FROM conversations 
             WHERE (participant_one = $1 AND participant_two = $2) 
                OR (participant_one = $2 AND participant_two = $1)`,
            [userId, contactId]
        );

        // 2. Jika tidak ada, buat percakapan baru
        if (conversation.rows.length === 0) {
            // Urutkan ID untuk konsistensi saat membuat data baru
            const participantOne = userId < contactId ? userId : contactId;
            const participantTwo = userId > contactId ? userId : contactId;
            
            conversation = await pool.query(
                'INSERT INTO conversations (participant_one, participant_two) VALUES ($1, $2) RETURNING id',
                [participantOne, participantTwo]
            );
        }

        // 3. Kembalikan ID percakapan
        res.status(200).json({ conversationId: conversation.rows[0].id });

    } catch (error) {
        console.error('Error finding or creating conversation:', error);
        res.status(500).json({ error: 'Failed to process conversation' });
    }
};