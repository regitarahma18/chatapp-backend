// File: src/socket.ts

import { Server } from 'socket.io';
import http from 'http';
import jwt from 'jsonwebtoken';

let io: Server;

export const initSocket = (httpServer: http.Server) => {
    io = new Server(httpServer, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"]
        }
    });

    // Middleware untuk otentikasi setiap koneksi WebSocket baru
    io.use((socket, next) => {
        try {
            // Ambil token dari header yang dikirim oleh Flutter
            const token = socket.handshake.headers.authorization?.split(' ')[1];

            console.log('--- 🔎 Menerima Token di Backend ---');
            console.log(token);

            if (!token) {
                console.error('❌ Otentikasi Socket Gagal: Token tidak ditemukan');
                return next(new Error('Token tidak ditemukan'));
            }

            // Verifikasi token secara sinkron
            const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string, [key: string]: any };
            
            console.log('---  Decoded Payload ---');
            console.log(decoded);

            // Pastikan hasil dekode token valid dan berisi userId
            if (!decoded || !decoded.id) {
                 console.error('❌ Otentikasi Socket Gagal: Token tidak valid atau tidak berisi userId');
                 return next(new Error('Token tidak valid'));
            }
            
            // Simpan informasi pengguna di objek socket untuk digunakan di semua event handler
            (socket as any).user = { userId: decoded.id };
            console.log(`   -> Token terverifikasi untuk User ID: ${decoded.userId}`);
            
            next(); // Izinkan koneksi untuk melanjutkan

        } catch (err) {
            console.error('❌ Otentikasi Socket Gagal:', (err as Error).message);
            return next(new Error('Otentikasi Gagal'));
        }
    });

    return io;
};

// Fungsi untuk mengambil instance 'io' yang sudah diinisialisasi dari file lain
export const getIO = (): Server => {
    if (!io) {
        throw new Error('Socket.io not initialized!');
    }
    return io;
};