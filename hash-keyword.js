// hash-keyword.js
import bcrypt from 'bcrypt';
import pool from './db.js';

async function saveKeyword() {
  const plaintextKeyword = 'palbra_screta'; // <-- Cambia esto por tu palabra clave real
  const saltRounds = 10;

  try {
    // 1. Hashear palabra clave
    const hashedKeyword = await bcrypt.hash(plaintextKeyword, saltRounds);
    
    // 2. Limpiar registros anteriores (Usamos pool.query directamente)
    await pool.query('TRUNCATE TABLE auth');
    
    // 3. Insertar el nuevo hash
    await pool.query('INSERT INTO auth (keyword) VALUES (?)', [hashedKeyword]);
    
    console.log('✅ Palabra clave hasheada y guardada con éxito en MySQL.');
  } catch (err) {
    console.error('❌ Error al guardar la palabra clave:', err);
  } finally {
    // 4. Cerramos el pool de este script para que la terminal no se quede colgada
    await pool.end();
  }
}

// Ejecutar la función
saveKeyword();