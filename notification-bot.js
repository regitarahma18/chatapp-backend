// notification-bot.js
const { Pool } = require('pg');
const cron = require('node-cron');
const axios = require('axios');

// --- KONFIGURASI ---
const pool = new Pool({
    // Sesuaikan dengan konfigurasi database Anda
    user: 'postgres',
    password: 'bismillah',
    host: 'localhost',
    port: 5432,
    database: 'newchatapp'
});

// Ganti dengan ID user 'system' yang sudah Anda buat
const BOT_USER_ID = '5acde37c-2304-41e8-975d-e7816d40460d'; 

// --- FUNGSI HELPER ---
async function sendMessageAsBot(groupId, messageContent) { // Ganti nama parameter agar lebih jelas
  const client = await pool.connect();
  try {
  const result = await client.query(
      // Gunakan sender_id dan content
      'INSERT INTO messages (group_id, sender_id, content) VALUES ($1, $2, $3) RETURNING *',
      [groupId, BOT_USER_ID, messageContent]
  );
  const savedMessage = result.rows[0];
    console.log(`Pesan bot ke grup ${groupId} berhasil disimpan di DB.`);

    // 2. Siapkan data lengkap untuk disiarkan
    const messageToSend = {
        id: savedMessage.id,
        content: savedMessage.content,
        created_at: savedMessage.created_at,
        group_id: savedMessage.group_id,
        sender_id: savedMessage.sender_id, // Gunakan nama kolom yang benar
        sender_name: 'Sistem Notifikasi'
    };

    // 3. Panggil API server utama untuk broadcast
    await axios.post('http://localhost:5000/api/system/broadcast', messageToSend);
    console.log(`   -> Permintaan broadcast untuk grup ${groupId} berhasil dikirim.`);

  } catch (error) {
      if (error.response) {
        console.error(`Gagal mengirim broadcast: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      } else {
        console.error(`Gagal memproses pesan untuk grup ${groupId}:`, error.message);
      }
  } finally {
    client.release();
  }
}
// --- FUNGSI LOGIKA NOTIFIKASI ---

/** Mengirim pengingat jadwal kuliah untuk hari ini */
async function sendScheduleReminders() {
  console.log('Menjalankan pengecekan jadwal harian...');
  // Daftar hari dalam bahasa Indonesia, sesuai dengan format di database Anda
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const today = days[new Date().getDay()];

  const query = `
    SELECT 
      k.id as group_id, 
      k.nama_kelas, 
      to_char(j.jam_mulai, 'HH24:MI') as jam_mulai, -- Format jam menjadi HH:MI
      j.ruangan 
    FROM jadwal_kuliah j
    JOIN kelas k ON j.kelas_id = k.id
    WHERE j.hari = $1 
    ORDER BY j.jam_mulai;
  `;
  
  try {
    const result = await pool.query(query, [today]);
    
    if (result.rows.length === 0) {
        console.log(`Tidak ada jadwal kuliah untuk hari ${today}.`);
        return;
    }
    
    for (const jadwal of result.rows) {
      const message = `
🗓️ Pengingat Jadwal Hari Ini

Halo, kelas ${jadwal.nama_kelas}!

Sekadar pengingat, jadwal perkuliahan untuk hari ini adalah:
⏰ Jam: ${jadwal.jam_mulai}
📍 Ruang: ${jadwal.ruangan}

Selamat belajar dan semoga harimu menyenangkan! 😊
      `.trim(); // .trim() untuk menghapus spasi berlebih
      await sendMessageAsBot(jadwal.group_id, message);
    }
  } catch(error) {
      console.error("Error saat mengambil data jadwal:", error);
  }
}

/** Mengirim pengingat deadline tugas H-3 dan H-1 */
async function sendDeadlineReminders() {
    console.log('Menjalankan pengecekan deadline tugas...');
    // Query untuk mengambil tugas yang deadline-nya 3 hari atau 1 hari dari sekarang
    const query = `
        SELECT 
          k.id as group_id, 
          k.nama_kelas, 
          t.judul, 
          t.deadline_at
        FROM tugas t
        JOIN kelas k ON t.kelas_id = k.id
        WHERE t.deadline_at::date IN (CURRENT_DATE + INTERVAL '3 days', CURRENT_DATE + INTERVAL '1 day');
    `;

    try {
        const result = await pool.query(query);

        if (result.rows.length === 0) {
            console.log("Tidak ada deadline tugas dalam waktu dekat.");
            return;
        }

        for (const tugas of result.rows) {
            const deadline = new Date(tugas.deadline_at).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
            const message = `
🔥 *PERHATIAN: DEADLINE TUGAS* 🔥

Untuk grup *${tugas.nama_kelas}*, jangan lupa:
- **Tugas**: ${tugas.judul}
- **Deadline**: ${deadline}

Segera selesaikan dan kumpulkan tepat waktu ya!
            `.trim();
            await sendMessageAsBot(tugas.group_id, message);
        }
    } catch(error) {
        console.error("Error saat mengambil data tugas:", error);
    }
}

// --- PENJADWALAN ---
console.log('Bot notifikasi telah aktif. Menunggu jadwal untuk berjalan...');

// Jalankan setiap hari jam 5:00 pagi untuk pengingat jadwal
cron.schedule('0 5 * * *', () => {
  console.log('Waktunya mengirim pengingat jadwal pagi!');
  sendScheduleReminders();
}, {
  timezone: "Asia/Jakarta"
});

// Jalankan setiap hari jam 8:00 pagi untuk pengingat deadline
cron.schedule('0 8 * * *', () => {
    console.log('Waktunya mengirim pengingat deadline!');
    sendDeadlineReminders();
}, {
    timezone: "Asia/Jakarta"
});

// ... (kode cron.schedule Anda) ...

// --- BAGIAN UNTUK TESTING MANUAL ---
async function testBot() {
  console.log('Menjalankan bot secara manual untuk testing...');

  // Pilih salah satu fungsi yang ingin di-test dengan menghapus tanda komentarnya
  await sendScheduleReminders();
  // await sendDeadlineReminders();

  // Tutup koneksi pool setelah selesai agar script bisa berhenti
  await pool.end();
}

testBot();