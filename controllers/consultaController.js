import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { chromium } from 'playwright';
import { resolverCaptcha } from './resolverCaptcha.js';
import ExcelJS from 'exceljs';
const URL = 'https://wsp.registraduria.gov.co/censo/consultar';
const SITE_KEY = '6LcthjAgAAAAAFIQLxy52074zanHv47cIvmIHglH';

export const guardarConsulta = async (req, res) => {
  const { userId, nombreCompleto, folio, cedula: nuip, socketId } = req.body;

  const emit = (msg) => {
    if (socketId && req.io) {
      req.io.to(socketId).emit("progreso", msg);
    }
    console.log(msg);
  };

  emit("🔄 Iniciando consulta...");
  //........................................

  const [existe] = await pool.query(
    'SELECT * FROM consultas WHERE cedula = ?',
    [nuip]
  );

  if (existe.length > 0) {
    emit("✅ Cédula existente ");
    // 2. Si existe, cruzar datos con la tabla users
    const [resultado] = await pool.query(
      `SELECT * FROM consultas c JOIN users u ON c.userId = u.id WHERE c.cedula = ?`,
      [nuip]
    );
 console.log("cedula existe")
 emit("❌ cedula existe , Nombre del lider que lo tiene registrado : "+resultado[0].nombre);
 
 return res.status(500).json({ success: false, message: 'cedula existe'+resultado });
}
















  //.................................................

 

  const browser = await chromium.launch({
    headless: true, // no usar true porque bloquea en este sitio
    args: ["--no-sandbox"],
    env: {
      DISPLAY: ":10.0"}
  });

  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/115.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 720 },
    locale: 'es-CO'
  });

  const page = await context.newPage();

  try {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });

    emit("✏️ Escribiendo cédula...");
    await page.focus('#nuip');
    await page.type('#nuip', nuip, { delay: 100 });

    emit("🔐 Resolviendo reCAPTCHA...");
    const token = await resolverCaptcha(SITE_KEY, URL, emit);

    emit("✅ Insertando token CAPTCHA...");
    await page.evaluate((captchaToken) => {
      const textarea = document.getElementById('g-recaptcha-response');
      textarea.value = captchaToken;
      textarea.dispatchEvent(new Event('change'));
    }, token);

    emit("📤 Enviando formulario...");
    await page.click('#enviar');

    emit("⏳ Esperando respuesta...");
    await page.waitForSelector('#success', { timeout: 10000 });

    const resultado = await page.$eval('#success', el => el.innerText.trim());
    const lineas = resultado.split('\n').map(l => l.trim()).filter(Boolean);

    let departamento = '', municipio = '', puesto = '', direccion = '', mesa = '', observacion = '';

    if (lineas.length >= 2 && lineas[0].includes('\t') && lineas[1].includes('\t')) {
      const encabezado = lineas[0].split('\t');
      const valores = lineas[1].split('\t');

      encabezado.forEach((col, i) => {
        const valor = valores[i]?.trim() || '';
        switch (col.toUpperCase()) {
          case 'DEPARTAMENTO':
            departamento = valor;
            break;
          case 'MUNICIPIO':
            municipio = valor;
            break;
          case 'PUESTO':
            puesto = valor;
            break;
          case 'DIRECCIÓN':
            direccion = valor;
            break;
          case 'MESA':
            mesa = valor;
            break;
        }
      });

      observacion = lineas.slice(2).join(' ').trim();
    } else {
      const extraerDato = (etiqueta) => {
        const linea = lineas.find(l => l.startsWith(etiqueta));
        return linea ? linea.split(':')[1]?.trim() : '';
      };

      departamento = extraerDato('DEPARTAMENTO');
      municipio = extraerDato('MUNICIPIO');
      puesto = extraerDato('PUESTO');
      direccion = extraerDato('DIRECCIÓN');
      mesa = extraerDato('MESA');

      const sinDatos =
        !departamento && !municipio && !puesto && !direccion && !mesa;

      observacion = sinDatos ? resultado : extraerDato('OBSERVACIÓN');
    }

    const data = {
      userId,
      nombreCompleto,
      folio,
      cedula: nuip,
      departamento,
      municipio,
      puesto,
      direccion,
      mesa,
      observacion,
      createdAt: new Date()
    };

    const sql = `
      INSERT INTO consultas 
      (userId, nombreCompleto, folio, cedula, departamento, municipio, puesto, direccion, mesa, observacion, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const valores = [
      data.userId,
      data.nombreCompleto,
      data.folio,
      data.cedula,
      data.departamento,
      data.municipio,
      data.puesto,
      data.direccion,
      data.mesa,
      data.observacion,
      data.createdAt
    ];

    await pool.query(sql, valores);

    emit("✅ Consulta finalizada.");
    console.log('\n✅ REGISTRO GUARDADO Y DATOS:', data);

    return res.json(data);

  } catch (err) {
    emit("❌ Error durante la consulta.");
    console.error('❌ Error en scraping:', err.message);
    return res.status(500).json({ success: false, message: 'Error durante la consulta' });
  } finally {
    await browser.close();
  }
};

// GET /consultas/:userId
export const consultarid = async (req, res) => {
  const { userId } = req.params;
  try {
    const [rows] = await pool.query('SELECT * FROM consultas WHERE userId = ? ORDER BY createdAt DESC', [userId]);
    res.json(rows);
  } catch (error) {
    console.error('Error al consultar la base de datos:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
};
// GET /consultas/:userId
export const deleteid = async (req, res) => {
  console.log("borre")
  try {
    const { id } = req.params;
    console.log(id)
    const [result] = await pool.query('DELETE FROM consultas WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    res.json({ message: 'Usuario eliminado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al eliminar usuario' });
  }
};

export const countConsultasByUser = async (req, res) => {
  try {
    const { userId } = req.params;
console.log("paso")
    // Ejecutar consulta con pool
    const [rows] = await pool.query(
      'SELECT COUNT(*) AS total FROM consultas WHERE userId = ?',
      [userId]
    );

    res.json({ total: rows[0].total });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al contar registros---' });
  }
};


export const descargarExcel  = async (req, res) => {
  console.log("descargar2")
  try {
    const { userId } = req.params;
    const [rows] = await pool.query('SELECT * FROM consultas WHERE userId = ?', [userId]);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Consultas');

    // Agregar encabezados
    worksheet.columns = Object.keys(rows[0] || {}).map(key => ({
      header: key,
      key: key,
      width: 20
    }));

    // Agregar datos
    rows.forEach(row => worksheet.addRow(row));

    // Configurar headers de descarga
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=consultas_${userId}.xlsx`
    );

    await workbook.xlsx.write(res);
    res.status(200).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error generando el Excel' });
  }
};
