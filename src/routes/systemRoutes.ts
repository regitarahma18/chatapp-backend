// File baru: src/routes/systemRoutes.ts

import { Router } from 'express';
import { broadcastMessage } from '../controllers/systemController';

const router = Router();

// Kita definisikan bahwa metode POST di alamat '/broadcast' 
// akan menjalankan fungsi broadcastMessage dari controller
router.post('/broadcast', broadcastMessage);

export default router;