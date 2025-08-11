import { Request, Response } from 'express';
import pool from '../models/db';

export const getAllFakultas = async (req: Request, res: Response) => {
    try {
        const result = await pool.query('SELECT id, nama_fakultas FROM fakultas ORDER BY nama_fakultas');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch fakultas' });
    }
};

export const getProdiByFakultas = async (req: Request, res: Response) => {
    const { fakultasId } = req.params;
    try {
        const result = await pool.query(
            'SELECT id, nama_prodi FROM prodi WHERE fakultas_id = $1 ORDER BY nama_prodi',
            [fakultasId]
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch prodi' });
    }
};
