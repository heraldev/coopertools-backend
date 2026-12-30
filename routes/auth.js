// routes/auth.js
import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'mi_firma_secreta_super_segura';

router.post('/login', async (req, res) => {
  const { keyword } = req.body;

  if (!keyword) {
    return res.status(400).json({ error: 'Password requerida' });
  }

  try {
    // Usamos el pool de db.js. Desestructuramos [rows] de la respuesta de mysql2
    const [rows] = await pool.query('SELECT keyword FROM auth LIMIT 1');
    
    if (rows.length === 0) {
      return res.status(500).json({ error: 'No hay password configurada' });
    }

    const hashedKeyword = rows[0].keyword;
    const match = await bcrypt.compare(keyword, hashedKeyword);

    if (!match) {
      return res.status(401).json({ error: 'incorrect or session expired' });
    }

    const token = jwt.sign({ authenticated: true }, JWT_SECRET, { expiresIn: '1d' });
    return res.json({ token });

  } catch (error) {
    console.error('Error en el login:', error);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

export default router;