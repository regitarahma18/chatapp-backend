import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { enrollToClass } from '../controllers/krsController';

const router = Router();

// Endpoint untuk mahasiswa mendaftar ke sebuah kelas
router.post('/enroll', verifyToken, enrollToClass);

export default router;