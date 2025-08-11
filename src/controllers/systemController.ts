// controllers/systemController.ts

import { Request, Response } from 'express';
import { getIO } from '../socket';

export const broadcastMessage = async (req: Request, res: Response) => {
    console.log('--- ✅ 1. Endpoint Broadcast Diterima ---'); // <-- LOG 1
    const messageData = req.body;
    console.log('   -> Data Pesan:', messageData); // <-- LOG 2

    const io = getIO();
    io.to(messageData.group_id).emit('newGroupMessage', messageData);
    
    console.log(`--- ✅ 2. Broadcast ke Room "${messageData.group_id}" Terkirim ---`); // <-- LOG 3
    
    res.status(200).json({ success: true, message: 'Broadcast berhasil' });
};