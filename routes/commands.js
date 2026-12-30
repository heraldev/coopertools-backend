import { Router } from 'express';
import pool from '../db.js';

const router = Router();

// GET comandos por categoría, agrupados por grupo
router.get('/:categoryId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM commands WHERE category_id = ? ORDER BY grupo ASC, id ASC',
      [req.params.categoryId]
    );
    // Agrupar por grupo
    const grupos = {};
    for (const row of rows) {
      const g = row.grupo || 'General';
      if (!grupos[g]) grupos[g] = [];
      grupos[g].push(row);
    }
    res.json({ grupos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST agregar comando
router.post('/', async (req, res) => {
  const { category_id, comando, descripcion, grupo } = req.body;
  if (!category_id || !comando?.trim() || !descripcion?.trim())
    return res.status(400).json({ error: 'category_id, comando y descripcion son requeridos' });
  try {
    const [result] = await pool.query(
      'INSERT INTO commands (category_id, comando, descripcion, grupo) VALUES (?, ?, ?, ?)',
      [category_id, comando.trim(), descripcion.trim(), grupo?.trim() || null]
    );
    const [[cmd]] = await pool.query('SELECT * FROM commands WHERE id = ?', [result.insertId]);
    res.status(201).json(cmd);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE comando
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM commands WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;