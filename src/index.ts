// File: src/index.ts (VERSI BERSIH DAN BENAR)

import express from 'express';
import { json } from 'body-parser';
import http from 'http';
import dotenv from 'dotenv';

import { initSocket } from './socket';
import { setupSocketEvents } from './socketEvents'; // Pastikan path ini benar

// Impor semua routes Anda
import authRoutes from './routes/authRoutes';
import conversationsRoutes from './routes/conversationsRoutes';
import messagesRoutes from './routes/messagesRoutes';
import contactsRoutes from './routes/contactsRoutes';
import groupsRoutes from './routes/groupsRoutes';
import academicRoutes from './routes/academicRoutes';
import krsRoutes from './routes/krsRoutes';
import searchRoutes from './routes/searchRoutes';
import systemRoutes from './routes/systemRoutes';
// import systemRoutes from './routes/systemRoutes'; // Jangan lupa daftarkan ini juga

dotenv.config();

const app = express();
const server = http.createServer(app);
app.use(json());

// Inisialisasi Socket.IO dari file terpisah
const io = initSocket(server);

// Daftarkan semua event handler socket.io dari file terpisah
setupSocketEvents(io);

// Daftarkan semua route API
app.use('/auth', authRoutes);
app.use('/conversations', conversationsRoutes);
app.use('/messages', messagesRoutes);
app.use('/contacts', contactsRoutes);
app.use('/groups', groupsRoutes);
app.use('/academic', academicRoutes);
app.use('/krs', krsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/system', systemRoutes); // Daftarkan route untuk bot

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

app.get('/', (req, res) => {
    res.send("Server is up 🚀");
});