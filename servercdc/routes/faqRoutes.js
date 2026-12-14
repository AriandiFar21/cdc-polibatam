const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. READ ALL - Ambil semua data FAQ (mendukung filter ?kategori=...)
router.get('/', async (req, res) => {
  try {
    const { kategori } = req.query;
    let query = `
      SELECT 
        id_faq,
        pertanyaan,
        jawaban,
        kategori,
        DATE_FORMAT(tanggal_posting, '%Y-%m-%d') AS tanggal_posting
      FROM faq
      WHERE 1=1
    `;
    const params = [];

    if (kategori && kategori !== 'Semua') {
      query += ' AND kategori = ?';
      params.push(kategori);
    }

    query += ' ORDER BY id_faq ASC';

    const [rows] = await db.query(query, params);
    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data FAQ', error: error.message });
  }
});

// 2. READ ONE - Ambil detail 1 FAQ berdasarkan id_faq
router.get('/:id', async (req, res) => {
  try {
    const sql = `
      SELECT 
        id_faq,
        pertanyaan,
        jawaban,
        kategori,
        DATE_FORMAT(tanggal_posting, '%Y-%m-%d') AS tanggal_posting
      FROM faq
      WHERE id_faq = ?
    `;
    const [rows] = await db.query(sql, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Data FAQ tidak ditemukan' });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
});

// 3. CREATE - Tambah pertanyaan FAQ baru dari halaman Admin
router.post('/', async (req, res) => {
  try {
    const { pertanyaan, jawaban, kategori, tanggal_posting } = req.body;

    if (!pertanyaan || !jawaban || !kategori || !tanggal_posting) {
      return res.status(400).json({ message: 'Semua field wajib diisi!' });
    }

    const sql = `
      INSERT INTO faq (pertanyaan, jawaban, kategori, tanggal_posting)
      VALUES (?, ?, ?, ?)
    `;
    const values = [
      pertanyaan.trim(),
      jawaban.trim(),
      kategori.trim(),
      tanggal_posting,
    ];

    const [result] = await db.query(sql, values);

    res.status(201).json({
      message: 'FAQ berhasil ditambahkan',
      data: {
        id_faq: result.insertId,
        pertanyaan: pertanyaan.trim(),
        jawaban: jawaban.trim(),
        kategori: kategori.trim(),
        tanggal_posting,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambahkan FAQ', error: error.message });
  }
});

// 4. UPDATE - Edit data FAQ berdasarkan id_faq
router.put('/:id', async (req, res) => {
  try {
    const { pertanyaan, jawaban, kategori, tanggal_posting } = req.body;

    if (!pertanyaan || !jawaban || !kategori || !tanggal_posting) {
      return res.status(400).json({ message: 'Semua field wajib diisi!' });
    }

    const sql = `
      UPDATE faq SET
        pertanyaan = ?,
        jawaban = ?,
        kategori = ?,
        tanggal_posting = ?
      WHERE id_faq = ?
    `;
    const values = [
      pertanyaan.trim(),
      jawaban.trim(),
      kategori.trim(),
      tanggal_posting,
      req.params.id,
    ];

    const [result] = await db.query(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Data FAQ tidak ditemukan' });
    }

    res.status(200).json({
      message: 'FAQ berhasil diperbarui',
      data: {
        id_faq: Number(req.params.id),
        pertanyaan: pertanyaan.trim(),
        jawaban: jawaban.trim(),
        kategori: kategori.trim(),
        tanggal_posting,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal memperbarui FAQ', error: error.message });
  }
});

// 5. DELETE - Hapus data FAQ berdasarkan id_faq
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM faq WHERE id_faq = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Data FAQ tidak ditemukan' });
    }

    res.status(200).json({ message: 'FAQ berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus FAQ', error: error.message });
  }
});

module.exports = router;