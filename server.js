import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http'; // ⚠️ importante
import { Server } from 'socket.io';

import authRoutes from './routes/authRoutes.js';
import usersRoutes from './routes/usersRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import consultaRoutes from './routes/consultaRoutes.js';
import graficaRoutes from './routes/graficaRoutes.js';
dotenv.config();

const app = express();
const server = http.createServer(app); // ⚠️ Crear servidor manualmente

// Configurar socket.io
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173', // ⚠️ Ajusta a tu frontend real
    methods: ['GET', 'POST']
  }
});

// Middleware global para inyectar io en req
app.use((req, res, next) => {
  req.io = io;
  next();
});

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/consulta', consultaRoutes);
app.use('/api/graficas', graficaRoutes);

// Socket conectado
io.on('connection', (socket) => {
  console.log('🟢 Cliente conectado via Socket.IO:', socket.id);

  socket.on('disconnect', () => {
    console.log('🔴 Cliente desconectado:', socket.id);
  });
});

// Arrancar servidor
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en el puerto ${PORT}`);
});
