const express = require('express');
const router = express.Router();
const db = require('../config/db');

const cleanText = (val, fallback = '') =>
  val !== undefined && val !== null && String(val).trim() !== ''
    ? String(val).trim()
    : fallback;

const cleanDate = (val) => {
  if (!val) return new Date().toISOString().split('T')[0];
  const datePart = String(val).trim().split('T')[0];
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart)
    ? datePart
    : new Date().toISOString().split('T')[0];
};

const SELECT_FIELDS = `
  SELECT
    id_faq,
    COALESCE(pertanyaan, '') AS pertanyaan,
    COALESCE(jawaban, '') AS jawaban,
    COALESCE(kategori, 'Layanan & Umum') AS kategori,
    COALESCE(DATE_FORMAT(tanggal_posting, '%Y-%m-%d'), CAST(tanggal_posting AS CHAR), '') AS tanggal_posting
  FROM faq
`;

// 1. READ ALL - Ambil semua FAQ (mendukung filter ?kategori=... & ?sort=desc)
router.get('/', async (req, res) => {
  try {
    const { kategori, sort } = req.query;
    let query = `${SELECT_FIELDS} WHERE 1=1`;
    const params = [];

    if (kategori && kategori !== 'Semua') {
      query += ' AND kategori = ?';
      params.push(String(kategori).trim());
    }

    query += sort === 'desc' ? ' ORDER BY id_faq DESC' : ' ORDER BY id_faq ASC';

    const [rows] = await db.query(query, params);
    return res.status(200).json(rows);
  } catch (error) {
    console.error('Error GET /faq:', error);
    return res.status(500).json({
      message: 'Gagal mengambil data FAQ',
      error: error.message,
    });
  }
});

// 2. READ ONE - Ambil detail 1 FAQ berdasarkan id_faq
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      `${SELECT_FIELDS} WHERE id_faq = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Data FAQ tidak ditemukan' });
    }

    return res.status(200).json(rows[0]);
  } catch (error) {
    console.error('Error GET /faq/:id:', error);
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message,
    });
  }
});

// 3. CREATE - Tambah FAQ baru dari halaman Admin
router.post('/', async (req, res) => {
  try {
    const { pertanyaan, jawaban, kategori, tanggal_posting } = req.body;

    const finalPertanyaan = cleanText(pertanyaan);
    const finalJawaban = cleanText(jawaban);
    const finalKategori = cleanText(kategori, 'Lowongan & Pendaftaran');
    const finalTanggal = cleanDate(tanggal_posting);

    if (!finalPertanyaan || !finalJawaban || !finalKategori) {
      return res.status(400).json({
        message: 'Pertanyaan, jawaban, dan kategori wajib diisi!',
      });
    }

    const sql = `
      INSERT INTO faq (pertanyaan, jawaban, kategori, tanggal_posting)
      VALUES (?, ?, ?, ?)
    `;

    const [result] = await db.query(sql, [
      finalPertanyaan,
      finalJawaban,
      finalKategori,
      finalTanggal,
    ]);

    return res.status(201).json({
      message: 'FAQ berhasil ditambahkan',
      data: {
        id_faq: result.insertId,
        pertanyaan: finalPertanyaan,
        jawaban: finalJawaban,
        kategori: finalKategori,
        tanggal_posting: finalTanggal,
      },
    });
  } catch (error) {
    console.error('Error POST /faq:', error);
    return res.status(500).json({
      message: 'Gagal menambahkan FAQ',
      error: error.message,
    });
  }
});

// 4. UPDATE - Edit FAQ berdasarkan id_faq
router.put('/:id', async (req, res) => {
  try {
    const { pertanyaan, jawaban, kategori, tanggal_posting } = req.body;

    const finalPertanyaan = cleanText(pertanyaan);
    const finalJawaban = cleanText(jawaban);
    const finalKategori = cleanText(kategori, 'Lowongan & Pendaftaran');
    const finalTanggal = cleanDate(tanggal_posting);

    if (!finalPertanyaan || !finalJawaban || !finalKategori) {
      return res.status(400).json({
        message: 'Pertanyaan, jawaban, dan kategori wajib diisi!',
      });
    }

    const sql = `
      UPDATE faq SET
        pertanyaan = ?,
        jawaban = ?,
        kategori = ?,
        tanggal_posting = ?
      WHERE id_faq = ?
    `;

    const [result] = await db.query(sql, [
      finalPertanyaan,
      finalJawaban,
      finalKategori,
      finalTanggal,
      req.params.id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Data FAQ tidak ditemukan' });
    }

    return res.status(200).json({
      message: 'FAQ berhasil diperbarui',
      data: {
        id_faq: Number(req.params.id),
        pertanyaan: finalPertanyaan,
        jawaban: finalJawaban,
        kategori: finalKategori,
        tanggal_posting: finalTanggal,
      },
    });
  } catch (error) {
    console.error('Error PUT /faq/:id:', error);
    return res.status(500).json({
      message: 'Gagal memperbarui FAQ',
      error: error.message,
    });
  }
});

// 5. DELETE - Hapus FAQ berdasarkan id_faq
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM faq WHERE id_faq = ?', [
      req.params.id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Data FAQ tidak ditemukan' });
    }

    return res.status(200).json({ message: 'FAQ berhasil dihapus' });
  } catch (error) {
    console.error('Error DELETE /faq/:id:', error);
    return res.status(500).json({
      message: 'Gagal menghapus FAQ',
      error: error.message,
    });
  }
});

module.exports = router;