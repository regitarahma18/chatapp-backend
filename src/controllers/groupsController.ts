import { Request, Response } from 'express';
import pool from '../models/db';

export const fetchUserGroups = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        const result = await pool.query(
            `SELECT 
                g.id, 
                g.name, 
                g.type,
                (SELECT u.username FROM users u WHERE u.id = m.sender_id) as last_message_sender,
                m.content as last_message,
                m.created_at as last_message_time
             FROM groups g
             JOIN group_members gm ON g.id = gm.group_id
             LEFT JOIN LATERAL (
                 SELECT content, sender_id, created_at
                 FROM messages
                 WHERE group_id = g.id
                 ORDER BY created_at DESC
                 LIMIT 1
             ) m ON true
             WHERE gm.user_id = $1
             ORDER BY last_message_time DESC NULLS LAST, g.type, g.name`,
            [userId]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching user groups:', error);
        res.status(500).json({ error: 'Failed to fetch groups' });
    }
};

export const fetchGroupMembers = async (req: Request, res: Response) => {
    const { groupId } = req.params;

    try {
        const result = await pool.query(
            `SELECT u.id, u.username, u.role
             FROM users u
             JOIN group_members gm ON u.id = gm.user_id
             WHERE gm.group_id = $1
             ORDER BY
               CASE u.role
                   WHEN 'dosen' THEN 1
                   WHEN 'tendik' THEN 2
                   WHEN 'mahasiswa' THEN 3
                   ELSE 4
               END,
               u.username`,
            [groupId]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching group members:', error);
        res.status(500).json({ error: 'Failed to fetch group members' });
    }
};