const { Pool } = require('pg');

// --- KONFIGURASI ---
const pool = new Pool({
    user: 'postgres',
    password: 'bismillah',
    host: 'localhost',
    port: 5432,
    database: 'newchatapp'
});

// --- FUNGSI HELPER ---
const findOrCreateGroup = async (client, name, type) => {
  const query = `
    WITH new_group AS (
      INSERT INTO groups (name, type)
      VALUES ($1, $2)
      ON CONFLICT (name) DO NOTHING
      RETURNING id
    )
    SELECT id FROM new_group
    UNION ALL
    SELECT id FROM groups WHERE name = $1 AND type = $2
    LIMIT 1;
  `;
  const result = await client.query(query, [name, type]);
  if (!result.rows[0]) {
    throw new Error(`Gagal membuat atau menemukan grup dengan nama: ${name}`);
  }
  return result.rows[0];
};

const addUserToGroup = async (client, userId, groupId) => {
    // Jika userId atau groupId null/undefined, jangan lakukan apa-apa
    if (!userId || !groupId) {
        // console.warn(`Mencoba menambahkan user atau grup dengan ID null. user_id: ${userId}, group_id: ${groupId}`);
        return;
    }
    await client.query('INSERT INTO group_members (user_id, group_id) VALUES ($1, $2) ON CONFLICT (user_id, group_id) DO NOTHING', [userId, groupId]);
};

// --- FUNGSI UTAMA ---
async function syncKrsToGroups() {
    const client = await pool.connect();
    console.log('Memulai proses sinkronisasi data KRS ke grup chat...');

    try {
        await client.query('BEGIN');

        // 1. Ambil semua data pendaftaran KRS beserta detail kelasnya
        const enrollments = await client.query(`
            SELECT 
                krs.mahasiswa_id,
                k.nama_kelas,
                k.dosen_id
            FROM krs_mahasiswa krs
            JOIN kelas k ON krs.kelas_id = k.id
        `);

        if (enrollments.rows.length === 0) {
            console.log('Tidak ada data KRS untuk disinkronkan.');
            return;
        }

        console.log(`Menemukan ${enrollments.rows.length} data pendaftaran untuk diproses...`);

        // 2. Proses setiap pendaftaran
        for (const enrollment of enrollments.rows) {
            const { mahasiswa_id, nama_kelas, dosen_id } = enrollment;

            // Buat/cari grup dan tambahkan anggota
            const group = await findOrCreateGroup(client, nama_kelas, 'kelas');
            await addUserToGroup(client, mahasiswa_id, group.id);
            await addUserToGroup(client, dosen_id, group.id);
            
            console.log(`-> Memproses pendaftaran untuk grup "${nama_kelas}"`);
        }

        await client.query('COMMIT');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Terjadi error selama proses sinkronisasi:', error);
    } finally {
        console.log('\n============================================================');
        console.log('Proses sinkronisasi selesai.');
        console.log('============================================================');
        await client.release();
        await pool.end();
    }
}

// Jalankan fungsi sinkronisasi
syncKrsToGroups();
