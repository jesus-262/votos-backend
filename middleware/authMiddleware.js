import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

export const verifyToken = (req, res, next) => {
  console.log("🛡️ Middleware verifyToken ejecutado");

  const authHeader = req.headers.authorization;

  if (!authHeader) {
    console.log("❌ Token no proporcionado");
    return res.status(401).json({ message: 'Token no proporcionado' });
  }

  const token = authHeader.split(' ')[1];
  console.log("📨 Token recibido:", token);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
   // console.log("✅ Token decodificado:", decoded);
    next(); // 🔥 esto es CLAVE para que pase al siguiente handler
  } catch (err) {
    console.error("⛔ Token inválido o expirado:", err.message);
    return res.status(403).json({ message: 'Token inválido o expirado' });
  }
};
