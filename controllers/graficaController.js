import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { chromium } from 'playwright';
import { resolverCaptcha } from './resolverCaptcha.js';
import ExcelJS from 'exceljs';
const URL = 'https://wsp.registraduria.gov.co/censo/consultar';


export const graficaIndividualporcomunaypuesto = async (req, res) => {


  const { userId } = req.params;

  /*
  if (!userId || isNaN(Number(userId))) {
    return res.status(400).json({ error: 'Parámetro userId inválido' });
  }*/

  const query = `
    SELECT d.PUESTO, d.COMUNA, COUNT(*) AS total_registros
    FROM consultas c
    JOIN divipole d ON c.puesto = d.puesto
    WHERE c.userId = ?
    GROUP BY d.PUESTO, d.COMUNA
    ORDER BY d.COMUNA, total_registros DESC;
  `;

  try {
    const [rows] = await pool.execute(query, [userId]);

    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const graficaIndividualporcomuna = async (req, res) => {


  const { userId } = req.params;


  const query = `
    SELECT d.COMUNA, COUNT(*) AS total_registros
    FROM consultas c
    JOIN divipole d ON c.puesto = d.puesto
    WHERE c.userId = ?
    GROUP BY d.COMUNA
    ORDER BY d.COMUNA DESC;
  `;

  try {
    const [rows] = await pool.execute(query, [userId]);
    
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};





export const graficaIndividualporcomunageneral = async (req, res) => {


  const query = `
    SELECT d.COMUNA, COUNT(*) AS total_registros
    FROM consultas c
    JOIN divipole d ON c.puesto = d.puesto
    GROUP BY d.COMUNA
    ORDER BY d.COMUNA ASC;
  `;

  try {
    const [rows] = await pool.execute(query);

    res.json(rows);
  } catch (error) {
    console.error("Error en graficaIndividualporcomuna:", error);
    res.status(500).json({ error: error.message });
  }
};

export const graficaIndividualporcomunaypuestogeneral = async (req, res) => {


  const query = `
    SELECT d.PUESTO, d.COMUNA, COUNT(*) AS total_registros
    FROM consultas c
    JOIN divipole d ON c.puesto = d.puesto
    GROUP BY d.PUESTO, d.COMUNA
    ORDER BY d.COMUNA, total_registros DESC;
  `;



  try {
    const [rows] = await pool.execute(query);

    res.json(rows);
  } catch (error) {
    console.error("Error en graficaIndividualporcomunaypuesto:", error);
    res.status(500).json({ error: error.message });
  }
};
export const descargarExcelGeneral = async (req, res) => {
  console.log("aver")
  try {
    console.log("aver")
    const [rows] = await pool.query('SELECT * FROM consultas');

    if (!rows.length) {
      return res.status(404).json({ message: 'No hay registros para descargar' });
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Consultas');

    // Encabezados
    worksheet.columns = Object.keys(rows[0]).map(key => ({
      header: key,
      key,
      width: 20
    }));

    // Datos
    rows.forEach(row => worksheet.addRow(row));

    // Configurar headers de descarga
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=consultas.xlsx'
    );

    // Usar writeBuffer para obtener el archivo como buffer
    const buffer = await workbook.xlsx.writeBuffer();
    res.send(buffer);
  } catch (error) {
    console.error('Error generando Excel:', error);
    res.status(500).json({ message: 'Error generando el Excel' });
  }
};