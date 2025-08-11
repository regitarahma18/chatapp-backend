// File: src/socketEvents.ts (VERSI LENGKAP FINAL)

import { Server, Socket } from 'socket.io';
import pool from './models/db';
import { saveGroupMessage, savePrivateMessage } from './controllers/messagesController';

export const setupSocketEvents = (io: Server) => {
  io.on('connection', (socket: Socket) => {
    const user = (socket as any).user;
    console.log(`✅ Pengguna terhubung: ${socket.id}, User ID: ${user?.userId}`);

    // ===============================================
    // == BAGIAN UNTUK PRIVATE CHAT (1-on-1)
    // ===============================================
    socket.on('joinConversation', (conversationId) => {
      socket.join(conversationId);
      console.log(`   -> User ${socket.id} bergabung ke room conversation: ${conversationId}`);
    });

    socket.on('sendMessage', async (message) => {
        const { conversationId, content } = message;
        const senderId = user?.userId;

        if (!senderId) return;

        try {
            const savedMessage = await savePrivateMessage(conversationId, senderId, content);
            
            // Kirim pesan baru ke room conversation yang benar
            io.to(conversationId).emit('newMessage', savedMessage);
            
            // Kirim sinyal update ke daftar percakapan
            io.emit('conversationUpdated', {
                conversationId,
                lastMessage: savedMessage.content,
                lastMessageTime: savedMessage.created_at,
            });
        } catch (err) {
            console.error('Gagal memproses pesan pribadi:', err);
        }
    });

    // ===============================================
    // == BAGIAN UNTUK GROUP CHAT
    // ===============================================
    socket.on('joinGroup', (groupId) => {
      socket.join(groupId);
      console.log(`   -> User ${socket.id} bergabung ke room grup: ${groupId}`);
    });

    socket.on('leaveGroup', (groupId) => {
      socket.leave(groupId);
      console.log(`   -> User ${socket.id} meninggalkan room grup: ${groupId}`);
    });

    socket.on('sendGroupMessage', async (message) => {
      const { groupId, content } = message;
      const senderId = user?.userId;

      if (!senderId) return;

      try {
        const savedMessage = await saveGroupMessage(groupId, senderId, content);
        const userResult = await pool.query('SELECT username FROM users WHERE id = $1', [senderId]);
        const senderName = userResult.rows[0]?.username || 'Unknown';

        const messageToSend = { 
            ...savedMessage, 
            sender_name: senderName
        };
        
        io.to(groupId).emit('newGroupMessage', messageToSend);
        
        const updatePayload = {
            groupId: groupId,
            lastMessage: messageToSend.content,
            lastMessageTime: messageToSend.created_at,
            lastMessageSender: senderName
        };
        io.emit('groupUpdated', updatePayload);
      } catch (err) {
        console.error('Gagal memproses pesan grup', err);
      }
    });

    // ===============================================
    // == EVENT UMUM
    // ===============================================
    socket.on('disconnect', () => {
      console.log(`❌ Pengguna terputus: ${socket.id}`);
    });
  });
};