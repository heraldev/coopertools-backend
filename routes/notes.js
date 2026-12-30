import { Router } from 'express';
import pool from '../db.js';

const router = Router();

// GET todas las notas (paginado, 20 por página)
router.get('/', async (req, res) => {
  const page  = parseInt(req.query.page  || '1');
  const limit = parseInt(req.query.limit || '20');
  const offset = (page - 1) * limit;
  try {
    const [rows]  = await pool.query('SELECT * FROM notes ORDER BY created_at DESC LIMIT ? OFFSET ?', [limit, offset]);
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM notes');
    res.json({ notes: rows, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST crear nota
router.post('/', async (req, res) => {
  const { content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Contenido requerido' });
  try {
    const [result] = await pool.query('INSERT INTO notes (content) VALUES (?)', [content.trim()]);
    const [[note]] = await pool.query('SELECT * FROM notes WHERE id = ?', [result.insertId]);
    res.status(201).json(note);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE nota
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM notes WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;