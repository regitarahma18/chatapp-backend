import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import pool from '../models/db';
import jwt from 'jsonwebtoken';

const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET || 'chatappkey';

const findOrCreateGroup = async (name: string, type: 'fakultas' | 'prodi' | 'role') => {
    let groupResult = await pool.query('SELECT id FROM groups WHERE name = $1 AND type = $2', [name, type]);
    if (groupResult.rows.length > 0) {
        return groupResult.rows[0];
    }
    groupResult = await pool.query('INSERT INTO groups (name, type) VALUES ($1, $2) RETURNING id', [name, type]);
    return groupResult.rows[0];
};

const addUserToGroup = async (userId: string, groupId: string) => {
    await pool.query('INSERT INTO group_members (user_id, group_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, groupId]);
};

export const register = async(req: Request, res: Response): Promise<any> => {
    const {username, email, password, prodi_id, role} = req.body;

    if (!username || !email || !password || !prodi_id || !role) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    try {
        const academicInfo = await pool.query(
            `SELECT p.nama_prodi, f.nama_fakultas 
             FROM prodi p 
             JOIN fakultas f ON p.fakultas_id = f.id 
             WHERE p.id = $1`,
            [prodi_id]
        );

        if (academicInfo.rows.length === 0) {
            return res.status(400).json({ error: 'Invalid prodi_id' });
        }
        const { nama_prodi, nama_fakultas } = academicInfo.rows[0];

        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
        const result = await pool.query(
            'INSERT INTO users (username, email, password, prodi_id, role) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [username, email, hashedPassword, prodi_id, role]
        );
        const user = result.rows[0];

        const fakultasGroup = await findOrCreateGroup(nama_fakultas, 'fakultas');
        await addUserToGroup(user.id, fakultasGroup.id);

        const prodiGroup = await findOrCreateGroup(nama_prodi, 'prodi');
        await addUserToGroup(user.id, prodiGroup.id);

        const roleGroupName = `Grup ${role.charAt(0).toUpperCase() + role.slice(1)}`;
        const roleGroup = await findOrCreateGroup(roleGroupName, 'role');
        await addUserToGroup(user.id, roleGroup.id);

        const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '10h' });
        const { password: _, ...userData } = user;
        const finalResult = { ...userData, token };
        
        res.status(201).json({ user: finalResult });

    } catch (error) {
        console.error('Registration Error:', error);
        res.status(500).json({ error: 'Failed to register user' });
    }
}

export const login = async (req: Request, res: Response) => {
    const {email, password} = req.body;
    try{
        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );
        const user = result.rows[0];
        if(!user) return res.status(404).json({error: 'User not found'});

        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch) return res.status(400).json({error: 'Invalid credentials'});

        const token = jwt.sign({id: user.id}, JWT_SECRET, {expiresIn: '10h'});

        const { password: _, is_app_admin: __, ...userData } = user;
        const finalResult = { ...userData, token };
        
        res.json({user: finalResult});

    } catch (error){
        res.status(500).json({error: 'Failed to login'});
    }
};