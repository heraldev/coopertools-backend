import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import pool from '../db.js';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';

const router = Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Multer — guarda PDFs en public/uploads/
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, 'public/uploads/'),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Solo se permiten archivos PDF'));
  },
});

// ── Categorías ──────────────────────────────────────────────────────────────

router.get('/categories', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM doc_categories ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/categories', async (req, res) => {
  const { name, icono, descripcion } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Nombre requerido' });
  try {
    const [result] = await pool.query(
      'INSERT INTO doc_categories (name, icono, descripcion) VALUES (?, ?, ?)',
      [name.trim(), icono?.trim() || '📁', descripcion?.trim() || null]
    );
    const [[row]] = await pool.query('SELECT * FROM doc_categories WHERE id = ?', [result.insertId]);
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Documentos ───────────────────────────────────────────────────────────────

// GET todos por categoría
router.get('/', async (req, res) => {
  const { category_id } = req.query;
  try {
    const [rows] = category_id
      ? await pool.query('SELECT * FROM docs WHERE category_id = ? ORDER BY id DESC', [category_id])
      : await pool.query('SELECT * FROM docs ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST subir doc con PDF
router.post('/', upload.single('file'), async (req, res) => {
  const { category_id, title, description } = req.body;
  if (!category_id || !title || !req.file) {
    return res.status(400).json({ error: 'category_id, title y file son requeridos' });
  }
  const file_path = `/uploads/${req.file.filename}`;
  try {
    const [result] = await pool.query(
      'INSERT INTO docs (category_id, title, description, file_path) VALUES (?, ?, ?, ?)',
      [category_id, title, description || '', file_path]
    );
    const [[row]] = await pool.query('SELECT * FROM docs WHERE id = ?', [result.insertId]);
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE doc
router.delete('/:id', async (req, res) => {
  try {
    // 1. Obtener el path antes de borrar
    const [[doc]] = await pool.query('SELECT file_path FROM docs WHERE id = ?', [req.params.id]);
    
    if (!doc) return res.status(404).json({ error: 'Documento no encontrado' });

    // 2. Borrar de la BD
    await pool.query('DELETE FROM docs WHERE id = ?', [req.params.id]);

    // 3. Borrar el archivo físico
    // doc.file_path es algo como /uploads/1779925864497-866186.pdf
    const filePath = path.join(__dirname, '../public', doc.file_path);
    await fs.unlink(filePath).catch(() => {
      // Si el archivo ya no existe, no rompemos la respuesta
      console.warn('Archivo no encontrado en disco:', filePath);
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;