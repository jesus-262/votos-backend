import pool from '../config/db.js';

// Obtener todos los usuarios (id, nombre, correo y role)
export const getAllUsers = async (req, res) => {
    //console.log(paso)
  try {
    const [rows] = await pool.query('SELECT *  FROM users');
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    res.status(500).json({ message: 'Error al obtener usuarios' });
  }
};

// Eliminar usuario y sus consultas asociadas
export const deleteUser = async (req, res) => {
  const { id } = req.params;

  try {
    // Primero eliminar consultas relacionadas
    await pool.query('DELETE FROM consultas WHERE userId = ?', [id]);

    // Luego eliminar al usuario
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    res.json({ message: 'Usuario y consultas asociadas eliminados correctamente' });
  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    res.status(500).json({ message: 'Error al eliminar usuario y sus consultas' });
  }
};
