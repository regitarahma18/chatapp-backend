import { Router } from 'express';
import { getAllFakultas, getProdiByFakultas } from '../controllers/academicController';
import { verifyToken } from '../middlewares/authMiddleware';

const router = Router();

router.get('/fakultas', getAllFakultas);
router.get('/fakultas/:fakultasId/prodi', getProdiByFakultas);


export default router;