import express from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, (req, res) => {
  res.json({
    message: 'Bienvenido a la zona de usuarios 👤',
    user: req.user
  });
});

export default router;
