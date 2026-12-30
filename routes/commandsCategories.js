import { Router } from 'express';
import pool from '../db.js';

const router = Router();

// GET todas las categorías
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM commands_categories ORDER BY nombre ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST crear categoría
router.post('/', async (req, res) => {
  const { nombre, icono, color } = req.body;
  if (!nombre?.trim()) return res.status(400).json({ error: 'Nombre requerido' });
  try {
    const [result] = await pool.query(
      'INSERT INTO commands_categories (nombre, icono, color) VALUES (?, ?, ?)',
      [nombre.trim(), icono?.trim() || '📁', color?.trim() || 'from-slate-400 to-slate-500']
    );
    const [[cat]] = await pool.query(
      'SELECT * FROM commands_categories WHERE id = ?', [result.insertId]
    );
    res.status(201).json(cat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE categoría(no se usa)
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM commands_categories WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;