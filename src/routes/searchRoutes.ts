import express from 'express';
import { searchAll } from '../controllers/searchController';
// Jalur impor dan nama fungsi telah diperbaiki agar sesuai
// dengan kode authMiddleware yang Anda berikan.
import { verifyToken } from '../middlewares/authMiddleware';

const router = express.Router();

// Rute baru: GET /api/search?q=kata_kunci
// Sekarang menggunakan fungsi 'verifyToken' yang benar sebagai middleware.
router.get('/', verifyToken, searchAll);

export default router;
