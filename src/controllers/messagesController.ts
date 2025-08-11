import { Request, Response } from 'express';
import pool from '../models/db';

export const fetchAllMessagesByConversationId = async (req: Request, res: Response) => {
    const { conversationId } = req.params;

    try{
        const result = await pool.query(
            `
            SELECT m.id, m.content, m.sender_id, m.conversation_id, m.created_at
            From messages m
            Where m.conversation_id = $1
            Order by m.created_at ASC;
            `,
            [conversationId]
        );

        res.json(result.rows);
    } catch(err){
        res.status(500).json({error: 'Failed to fetch messages'});
    }
}

export const fetchAllMessagesByGroupId = async (req: Request, res: Response) => {
    const { groupId } = req.params;
    try {
        const result = await pool.query(
            `SELECT m.id, m.content, m.sender_id, m.group_id, m.created_at, u.username as sender_name
             FROM messages m
             JOIN users u ON u.id = m.sender_id
             WHERE m.group_id = $1
             ORDER BY m.created_at ASC;`,
            [groupId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error("Error fetching group messages:", err);
        res.status(500).json({ error: 'Failed to fetch group messages' });
    }
};

export const savePrivateMessage = async (conversationId: string, senderId: string, content: string) => {
    const result = await pool.query(
        `INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, $2, $3) RETURNING *;`,
        [conversationId, senderId, content]
    );
    return result.rows[0];
};

export const saveGroupMessage = async (groupId: string, senderId: string, content: string) => {
  const result = await pool.query(
    `INSERT INTO messages (group_id, sender_id, content) VALUES ($1, $2, $3) RETURNING *;`,
    [groupId, senderId, content]
  );
  return result.rows[0];
};