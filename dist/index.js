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
const express_1 = __importDefault(require("express"));
const body_parser_1 = require("body-parser");
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const conversationsRoutes_1 = __importDefault(require("./routes/conversationsRoutes"));
const messagesRoutes_1 = __importDefault(require("./routes/messagesRoutes"));
const messagesController_1 = require("./controllers/messagesController");
const console_1 = require("console");
const dotenv_1 = __importDefault(require("dotenv"));
const contactsRoutes_1 = __importDefault(require("./routes/contactsRoutes"));
const groupsRoutes_1 = __importDefault(require("./routes/groupsRoutes"));
const academicRoutes_1 = __importDefault(require("./routes/academicRoutes"));
const db_1 = __importDefault(require("./models/db"));
dotenv_1.default.config();
// interface SocketWithUser extends Socket {
//   user?: any; 
// }
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
app.use((0, body_parser_1.json)());
const io = new socket_io_1.Server(server, {
    cors: {
        origin: '*',
    }
});
app.use('/auth', authRoutes_1.default);
app.use('/conversations', conversationsRoutes_1.default);
app.use('/messages', messagesRoutes_1.default);
app.use('/contacts', contactsRoutes_1.default);
app.use('/groups', groupsRoutes_1.default);
app.use('/academic', academicRoutes_1.default);
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);
    console.log(`✅✅✅ A user IS TRYING to connect with ID: ${socket.id}`);
    // user1 ('abc) => "Hello"
    // --- Event untuk pesan pribadi (1-on-1) ---
    socket.on('joinConversation', (conversationId) => {
        socket.join(conversationId);
        console.log(`User ${socket.id} joined conversation room: ${conversationId}`);
    });
    socket.on('sendMessage', (message) => __awaiter(void 0, void 0, void 0, function* () {
        const { conversationId, senderId, content } = message;
        //console.log('Received sendMessage:', message);
        try {
            const savedMessage = yield (0, messagesController_1.savePrivateMessage)(conversationId, senderId, content);
            console.log("sendMessage : ");
            console.log(savedMessage);
            io.to(conversationId).emit('newMessage', savedMessage);
            io.emit('conversationUpdated', {
                conversationId,
                lastMessage: savedMessage.content,
                lastMessageTime: savedMessage.created_at,
            });
        }
        catch (err) {
            console.error('Failed to save private message', console_1.error);
        }
    }));
    // --- Event BARU untuk grup ---
    socket.on('joinAllGroups', (_a) => __awaiter(void 0, [_a], void 0, function* ({ userId }) {
        if (!userId)
            return;
        try {
            const result = yield db_1.default.query('SELECT group_id FROM group_members WHERE user_id = $1', [userId]);
            result.rows.forEach(group => {
                socket.join(group.group_id);
                console.log(`User ${socket.id} (UserID: ${userId}) joined group room: ${group.group_id}`);
            });
        }
        catch (error) {
            console.error('Failed to join user to group rooms:', error);
        }
    }));
    socket.on('sendGroupMessage', (message) => __awaiter(void 0, void 0, void 0, function* () {
        var _a;
        const { groupId, senderId, content } = message;
        try {
            const savedMessage = yield (0, messagesController_1.saveGroupMessage)(groupId, senderId, content);
            const userResult = yield db_1.default.query('SELECT username FROM users WHERE id = $1', [senderId]);
            const senderName = ((_a = userResult.rows[0]) === null || _a === void 0 ? void 0 : _a.username) || 'Unknown';
            const messageToSend = Object.assign(Object.assign({}, savedMessage), { sender_name: senderName });
            io.to(groupId).emit('newGroupMessage', messageToSend);
            io.emit('groupUpdated', { groupId });
        }
        catch (err) {
            console.error('Failed to save or send group message', err);
        }
    }));
    socket.on('connect_error', (err) => {
        console.log(`🔥🔥🔥 Connection Error: ${err.message}`);
    });
    socket.on('disconnect', () => {
        console.log('User disconnected', socket.id);
    });
});
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
app.get('/', (req, res) => {
    res.send("Server is up 🚀");
});
