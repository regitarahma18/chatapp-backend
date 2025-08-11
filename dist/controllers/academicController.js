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
exports.getProdiByFakultas = exports.getAllFakultas = void 0;
const db_1 = __importDefault(require("../models/db"));
const getAllFakultas = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const result = yield db_1.default.query('SELECT id, nama_fakultas FROM fakultas ORDER BY nama_fakultas');
        res.json(result.rows);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch fakultas' });
    }
});
exports.getAllFakultas = getAllFakultas;
const getProdiByFakultas = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { fakultasId } = req.params;
    try {
        const result = yield db_1.default.query('SELECT id, nama_prodi FROM prodi WHERE fakultas_id = $1 ORDER BY nama_prodi', [fakultasId]);
        res.json(result.rows);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch prodi' });
    }
});
exports.getProdiByFakultas = getProdiByFakultas;
