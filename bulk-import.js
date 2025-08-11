const fs = require('fs');
const csv = require('csv-parser');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

// --- KONFIGURASI ---
const csvFilePath = './users.csv'; // Nama file data pengguna Anda
const saltRounds = 10;

// Konfigurasi koneksi database (ambil dari file db.ts Anda)
const pool = new Pool({
    user: 'postgres',
    password: 'bismillah',
    host: 'localhost',
    port: 5432,
    database: 'newchatapp'
});

// ================================================================
// ▼▼▼ PERBAIKAN: Tambahkan fungsi helper dari authController ▼▼▼
// ================================================================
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
// ================================================================
// ▲▲▲ AKHIR DARI PERBAIKAN ▲▲▲
// ================================================================


// Fungsi utama untuk impor
async function importUsers() {
    const client = await pool.connect();
    console.log('Membaca file CSV...');

    const readStream = fs.createReadStream(csvFilePath)
        .pipe(csv());

    for await (const row of readStream) {
        try {
            // ================================================================
            // ▼▼▼ PERBAIKAN: Gunakan .trim() untuk membersihkan data dari spasi ▼▼▼
            // ================================================================
            const username = row.username.trim();
            const email = row.email.trim();
            const password = row.password.trim();
            const role = row.role.trim();
            const nama_prodi = row.nama_prodi.trim();
            // ================================================================
            // ▲▲▲ AKHIR DARI PERBAIKAN ▲▲▲
            // ================================================================

            // 1. Cari prodi_id dan nama_fakultas
            const academicInfo = await client.query(
                `SELECT p.id as prodi_id, f.nama_fakultas 
                 FROM prodi p 
                 JOIN fakultas f ON p.fakultas_id = f.id 
                 WHERE p.nama_prodi = $1`,
                [nama_prodi]
            );

            if (academicInfo.rows.length === 0) {
                console.warn(`PERINGATAN: Prodi "${nama_prodi}" untuk user ${email} tidak ditemukan. Melewatkan user ini.`);
                continue;
            }
            const { prodi_id, nama_fakultas } = academicInfo.rows[0];

            // 2. Hash password
            const hashedPassword = await bcrypt.hash(password, saltRounds);

            // 3. Masukkan pengguna dan dapatkan ID-nya kembali
            const userResult = await client.query(
                'INSERT INTO users (username, email, password, role, prodi_id) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING RETURNING id',
                [username, email, hashedPassword, role, prodi_id]
            );
            
            // Jika user sudah ada (karena ON CONFLICT), lewati penambahan grup
            if (userResult.rows.length === 0) {
                console.log(`User ${email} sudah ada, dilewatkan.`);
                continue;
            }
            const userId = userResult.rows[0].id;

            // ================================================================
            // ▼▼▼ PERBAIKAN: Tambahkan logika untuk memasukkan ke grup ▼▼▼
            // ================================================================
            // 4. Buat/cari grup dan tambahkan user sebagai anggota
            const fakultasGroup = await findOrCreateGroup(client, nama_fakultas, 'fakultas');
            await addUserToGroup(client, userId, fakultasGroup.id);

            const prodiGroup = await findOrCreateGroup(client, nama_prodi, 'prodi');
            await addUserToGroup(client, userId, prodiGroup.id);

            const roleGroupName = `Grup ${role.charAt(0).toUpperCase() + role.slice(1)}`;
            const roleGroup = await findOrCreateGroup(client, roleGroupName, 'role');
            await addUserToGroup(client, userId, roleGroup.id);
            // ================================================================
            // ▲▲▲ AKHIR DARI PERBAIKAN ▲▲▲
            // ================================================================

            console.log(`Berhasil memproses dan menghubungkan user ke grup: ${email}`);

        } catch (error) {
            console.error(`Gagal memproses baris: ${JSON.stringify(row)}`, error);
        }
    }

    console.log('\n============================================================');
    console.log('Proses impor selesai.');
    console.log('============================================================');
    await client.release();
    await pool.end();
}

// Jalankan fungsi impor
importUsers();
