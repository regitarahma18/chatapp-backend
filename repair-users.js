const { Pool } = require('pg');

// --- KONFIGURASI ---
// Konfigurasi koneksi database (ambil dari file db.ts Anda)
const pool = new Pool({
    user: 'postgres',
    password: 'bismillah',
    host: 'localhost',
    port: 5432,
    database: 'newchatapp'
});

// --- FUNGSI HELPER (Sama seperti di skrip lain) ---
const findOrCreateGroup = async (client, name, type) => {
    let groupResult = await client.query('SELECT id FROM groups WHERE name = $1 AND type = $2', [name, type]);
    if (groupResult.rows.length > 0) {
        return groupResult.rows[0];
    }
    groupResult = await client.query('INSERT INTO groups (name, type) VALUES ($1, $2) RETURNING id', [name, type]);
    return groupResult.rows[0];
};

const addUserToGroup = async (client, userId, groupId) => {
    await client.query('INSERT INTO group_members (user_id, group_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, groupId]);
};

// --- FUNGSI UTAMA UNTUK PERBAIKAN ---
async function repairUserGroups() {
    const client = await pool.connect();
    console.log('Memulai proses perbaikan keanggotaan grup...');

    try {
        // 1. Ambil semua user yang memiliki prodi_id dan role
        const usersToFix = await client.query(
            `SELECT u.id, u.email, u.role, p.nama_prodi, f.nama_fakultas 
             FROM users u
             JOIN prodi p ON u.prodi_id = p.id
             JOIN fakultas f ON p.fakultas_id = f.id
             WHERE u.prodi_id IS NOT NULL AND u.role IS NOT NULL`
        );

        if (usersToFix.rows.length === 0) {
            console.log('Tidak ada pengguna yang perlu diperbaiki.');
            return;
        }

        console.log(`Menemukan ${usersToFix.rows.length} pengguna untuk diproses...`);

        // 2. Lakukan perulangan untuk setiap user
        for (const user of usersToFix.rows) {
            const { id: userId, email, role, nama_prodi, nama_fakultas } = user;

            // Buat/cari grup dan tambahkan user sebagai anggota
            const fakultasGroup = await findOrCreateGroup(client, nama_fakultas, 'fakultas');
            await addUserToGroup(client, userId, fakultasGroup.id);

            const prodiGroup = await findOrCreateGroup(client, nama_prodi, 'prodi');
            await addUserToGroup(client, userId, prodiGroup.id);

            const roleGroupName = `Grup ${role.charAt(0).toUpperCase() + role.slice(1)}`;
            const roleGroup = await findOrCreateGroup(client, roleGroupName, 'role');
            await addUserToGroup(client, userId, roleGroup.id);

            console.log(`-> Berhasil memperbaiki keanggotaan grup untuk: ${email}`);
        }

    } catch (error) {
        console.error('Terjadi error selama proses perbaikan:', error);
    } finally {
        console.log('\n============================================================');
        console.log('Proses perbaikan selesai.');
        console.log('============================================================');
        await client.release();
        await pool.end();
    }
}

// Jalankan fungsi perbaikan
repairUserGroups();
