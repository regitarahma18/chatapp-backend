import {Router} from 'express';
import { login, register } from '../controllers/authController';
//import { register, login } from '';

const router = Router();

router.post('/register', register);
router.post('/login', login);

export default router;