import { Request, Response } from 'express';
import pool from '../models/db';

export const searchAll = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const query = req.query.q as string;

    if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!query || query.trim() === '') {
        return res.json([]); // Kembalikan array kosong jika query tidak ada
    }

    const searchQuery = `%${query}%`;

    try {
        // Query untuk mencari di percakapan personal
        const personalResults = await pool.query(
            `
            SELECT 
                'personal' as type,
                c.id as "conversationId",
                p.username as name,
                (SELECT content FROM messages m_inner WHERE m_inner.conversation_id = c.id AND m_inner.content ILIKE $1 ORDER BY m_inner.created_at DESC LIMIT 1) as "lastMessage",
                (SELECT created_at FROM messages m_inner WHERE m_inner.conversation_id = c.id AND m_inner.content ILIKE $1 ORDER BY m_inner.created_at DESC LIMIT 1) as "lastMessageTime"
            FROM conversations c
            JOIN conversation_participants cp ON c.id = cp.conversation_id
            -- Join untuk mendapatkan nama lawan bicara
            JOIN users p ON p.id = (
                SELECT user_id FROM conversation_participants WHERE conversation_id = c.id AND user_id != $2 LIMIT 1
            )
            -- Pastikan ada pesan yang cocok di percakapan ini
            WHERE cp.user_id = $2 AND EXISTS (
                SELECT 1 FROM messages m WHERE m.conversation_id = c.id AND m.content ILIKE $1
            )
            GROUP BY c.id, p.username;
            `,
            [searchQuery, userId]
        );

        // Query untuk mencari di grup
        const groupResults = await pool.query(
            `
            SELECT 
                'group' as type,
                g.id as "groupId",
                g.name,
                g.type as "groupType",
                (SELECT content FROM messages m_inner WHERE m_inner.group_id = g.id AND m_inner.content ILIKE $1 ORDER BY m_inner.created_at DESC LIMIT 1) as "lastMessage",
                (SELECT created_at FROM messages m_inner WHERE m_inner.group_id = g.id AND m_inner.content ILIKE $1 ORDER BY m_inner.created_at DESC LIMIT 1) as "lastMessageTime"
            FROM groups g
            JOIN group_members gm ON g.id = gm.group_id
            -- Pastikan ada pesan yang cocok di grup ini
            WHERE gm.user_id = $2 AND EXISTS (
                SELECT 1 FROM messages m WHERE m.group_id = g.id AND m.content ILIKE $1
            )
            GROUP BY g.id, g.name, g.type;
            `,
            [searchQuery, userId]
        );

        // Gabungkan hasil dan urutkan berdasarkan waktu pesan terakhir
        const combinedResults = [...personalResults.rows, ...groupResults.rows];
        combinedResults.sort((a, b) => {
            const timeA = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
            const timeB = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
            return timeB - timeA;
        });

        res.json(combinedResults);

    } catch (error) {
        console.error('Error during global search:', error);
        res.status(500).json({ error: 'Failed to perform search' });
    }
};
