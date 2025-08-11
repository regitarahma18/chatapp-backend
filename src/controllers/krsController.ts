import { Request, Response } from 'express';
import pool from '../models/db';

// Ambil fungsi helper dari authController atau definisikan ulang di sini
const findOrCreateGroup = async (client: any, name: string, type: string) => {
    let groupResult = await client.query('SELECT id FROM groups WHERE name = $1 AND type = $2', [name, type]);
    if (groupResult.rows.length > 0) {
        return groupResult.rows[0];
    }
    groupResult = await client.query('INSERT INTO groups (name, type) VALUES ($1, $2) RETURNING id', [name, type]);
    return groupResult.rows[0];
};

const addUserToGroup = async (client: any, userId: string, groupId: string) => {
    await client.query('INSERT INTO group_members (user_id, group_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, groupId]);
};


export const enrollToClass = async (req: Request, res: Response) => {
    const mahasiswaId = req.user?.id;
    const { kelasId } = req.body;

    if (!mahasiswaId || !kelasId) {
        return res.status(400).json({ error: 'Mahasiswa ID and Kelas ID are required.' });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN'); // Mulai transaksi

        // 1. Ambil detail kelas, termasuk nama kelas dan ID dosen
        const kelasResult = await client.query('SELECT nama_kelas, dosen_id FROM kelas WHERE id = $1', [kelasId]);
        if (kelasResult.rows.length === 0) {
            throw new Error('Kelas tidak ditemukan');
        }
        const { nama_kelas, dosen_id } = kelasResult.rows[0];

        // 2. Cari atau buat grup chat untuk kelas ini
        const group = await findOrCreateGroup(client, nama_kelas, 'kelas');
        const groupId = group.id;

        // 3. Tambahkan mahasiswa ke dalam grup chat kelas
        await addUserToGroup(client, mahasiswaId, groupId);

        // 4. Tambahkan dosen pengajar ke dalam grup chat kelas (jika belum ada)
        await addUserToGroup(client, dosen_id, groupId);

        // 5. Catat pendaftaran mahasiswa ke dalam tabel krs_mahasiswa
        await client.query(
            'INSERT INTO krs_mahasiswa (mahasiswa_id, kelas_id) VALUES ($1, $2)',
            [mahasiswaId, kelasId]
        );

        await client.query('COMMIT'); // Selesaikan transaksi
        res.status(201).json({ message: `Berhasil mendaftar ke kelas ${nama_kelas} dan bergabung ke grup chat.` });

    } catch (error) {
        await client.query('ROLLBACK'); // Batalkan transaksi jika ada error
        console.error('Error saat pendaftaran KRS:', error);
        res.status(500).json({ error: 'Gagal mendaftarkan ke kelas' });
    } finally {
        client.release();
    }
};
