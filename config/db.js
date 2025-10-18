import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  database: process.env.DB_NAME,
  password: process.env.DB_PASS,
  waitForConnections: true,
  connectionLimit: 10,
});

// Probar conexión
try {
  const connection = await pool.getConnection();
  console.log('✅ Conectado a la base de datos MySQL');
  connection.release();
} catch (error) {
  console.error('❌ Error al conectar a MySQL:', error.message);
}

export default pool;

