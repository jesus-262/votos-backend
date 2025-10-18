import express from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';
import { getAllUsers, deleteUser } from '../controllers/usersController.js';

const router = express.Router();

// Ruta de prueba: zona protegida para administradores
router.get('/', verifyToken, (req, res) => {
  if (req.user.role !== 'Administrador') {
    return res.status(403).json({ message: 'Acceso denegado: solo para administradores' });
  }

  res.json({
    message: 'Zona exclusiva de administradores 🛡️',
    user: req.user
  });
});

// Obtener todos los usuarios (solo para administradores)
router.get('/users', verifyToken, (req, res) => {
  console.log("🔍 TOKEN DECODIFICADO:", req.user);

  if ((req.user.role || '').trim().toLowerCase() !== 'administrador')  {
    console.log("⛔ ACCESO DENEGADO - ROL INCORRECTO:", req.user.role);
    return res.status(403).json({ message: 'Acceso denegado: solo para administradores' });
  }

  return getAllUsers(req, res);
});

// Eliminar un usuario y sus consultas (solo para administradores)
router.delete('/users/:id', verifyToken, (req, res) => {
  console.log("Acceso a admin/users con rol:", req.user.role);
  if (req.user.role !== 'Administrador') {
    return res.status(403).json({ message: 'Acceso denegado: solo para administradores' });
  }

  return deleteUser(req, res);
});

export default router;
