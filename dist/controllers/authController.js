"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = exports.register = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const db_1 = __importDefault(require("../models/db"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET || 'chatappkey';
const findOrCreateGroup = (name, type) => __awaiter(void 0, void 0, void 0, function* () {
    let groupResult = yield db_1.default.query('SELECT id FROM groups WHERE name = $1 AND type = $2', [name, type]);
    if (groupResult.rows.length > 0) {
        return groupResult.rows[0];
    }
    groupResult = yield db_1.default.query('INSERT INTO groups (name, type) VALUES ($1, $2) RETURNING id', [name, type]);
    return groupResult.rows[0];
});
const addUserToGroup = (userId, groupId) => __awaiter(void 0, void 0, void 0, function* () {
    yield db_1.default.query('INSERT INTO group_members (user_id, group_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, groupId]);
});
const register = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    //1. get username, email, password
    //2. insert those data into our db
    //3. return message, user
    const { username, email, password, prodi_id, role } = req.body;
    if (!username || !email || !password || !prodi_id || !role) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    try {
        // Ambil nama fakultas dan prodi dari database berdasarkan prodi_id
        const academicInfo = yield db_1.default.query(`SELECT p.nama_prodi, f.nama_fakultas 
                FROM prodi p 
                JOIN fakultas f ON p.fakultas_id = f.id 
                WHERE p.id = $1`, [prodi_id]);
        if (academicInfo.rows.length === 0) {
            return res.status(400).json({ error: 'Invalid prodi_id' });
        }
        const { nama_prodi, nama_fakultas } = academicInfo.rows[0];
        // Lanjutkan proses registrasi
        const hashedPassword = yield bcrypt_1.default.hash(password, SALT_ROUNDS);
        const result = yield db_1.default.query(
        // Simpan prodi_id dan role ke tabel users
        'INSERT INTO users (username, email, password, prodi_id, role) VALUES ($1, $2, $3, $4, $5) RETURNING *', [username, email, hashedPassword, prodi_id, role]);
        const user = result.rows[0];
        // Otomatisasi Grup menggunakan nama yang sudah diambil
        const fakultasGroup = yield findOrCreateGroup(nama_fakultas, 'fakultas');
        yield addUserToGroup(user.id, fakultasGroup.id);
        const prodiGroup = yield findOrCreateGroup(nama_prodi, 'prodi');
        yield addUserToGroup(user.id, prodiGroup.id);
        const roleGroupName = `Grup ${role.charAt(0).toUpperCase() + role.slice(1)}`;
        const roleGroup = yield findOrCreateGroup(roleGroupName, 'role');
        yield addUserToGroup(user.id, roleGroup.id);
        const token = jsonwebtoken_1.default.sign({ id: user.id }, JWT_SECRET, { expiresIn: '10h' });
        const finalResult = Object.assign(Object.assign({}, user), { token });
        res.status(201).json({ user: finalResult });
    }
    catch (error) {
        console.error('Registration Error:', error);
        res.status(500).json({ error: 'Failed to register user' });
    }
});
exports.register = register;
const login = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { email, password } = req.body;
    try {
        const result = yield db_1.default.query('SELECT * FROM users WHERE email = $1', [email]);
        const user = result.rows[0];
        if (!user)
            return res.status(404).json({ error: 'User not found' });
        const isMatch = yield bcrypt_1.default.compare(password, user.password);
        if (!isMatch)
            return res.status(400).json({ error: 'Invalid credentials' });
        const token = jsonwebtoken_1.default.sign({ id: user.id }, JWT_SECRET, { expiresIn: '10h' });
        let finalResult = Object.assign(Object.assign({}, user), { token });
        res.json({ user: finalResult });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to login' });
    }
});
exports.login = login;
