import db from '../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';



// REGISTRO DE USUARIO
export const registerUser = async (req, res) => {
  try {
    const { nombre, cedula, email, password, role } = req.body;

    if (!nombre || !cedula || !email || !password || !role) {
      return res.status(400).json({ message: "Todos los campos son obligatorios" });
    }

    // Verificar si el email ya existe
    const [userByEmail] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
    if (userByEmail.length > 0) {
      return res.status(409).json({ message: "El correo electrónico ya está registrado" });
    }

    // Verificar si la cédula ya existe
    const [userByCedula] = await db.query("SELECT * FROM users WHERE cedula = ?", [cedula]);
    if (userByCedula.length > 0) {
      return res.status(409).json({ message: "La cédula ya está registrada" });
    }

    // Encriptar contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insertar nuevo usuario
    const [result] = await db.query(
      "INSERT INTO users (nombre, cedula, email, password, role) VALUES (?, ?, ?, ?, ?)",
      [nombre, cedula, email, hashedPassword, role]
    );

    // Generar token
    const token = jwt.sign(
      { id: result.insertId, email, role, nombre },
      "clave_secreta",
      { expiresIn: "1h" }
    );

    res.status(201).json({
      message: "Usuario registrado correctamente",
      userId: result.insertId,
      token,
    });
  } catch (error) {
    console.error("Error al registrar usuario:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
};

// LOGIN DE USUARIO
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email y contraseña son requeridos" });
    }

    const [users] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
    const user = users[0];

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    // Comparar contraseña hasheada
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ message: "Contraseña incorrecta" });
    }

    const token = jwt.sign({
      id: user.id,
      nombre: user.nombre,
      role: user.role,
      email: user.email
    }, process.env.JWT_SECRET, { expiresIn: '1d' });

    res.status(200).json({
      message: "Inicio de sesión exitoso",
      token,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
};
