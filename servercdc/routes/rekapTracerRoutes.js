const express = require('express');
const router = express.Router();
const db = require('../config/db');

const parseNonNegInt = (val) => {
  if (val === '' || val === null || val === undefined) return 0;
  const num = Number(val);
  if (!Number.isInteger(num) || num < 0) return NaN;
  return num;
};

const parseOptionalFloat = (val) => {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return NaN;
  return Math.round(num * 10) / 10;
};

const normalizePayload = (body) => {
  const program_studi = String(body.program_studi || '').trim();
  const tahunRaw = Number(body.tahun_lulus);
  const tahun_lulus = Number.isInteger(tahunRaw) ? tahunRaw : NaN;
  const bekerja = parseNonNegInt(body.bekerja);
  const wirausaha = parseNonNegInt(body.wirausaha);
  const studi = parseNonNegInt(body.studi);
  const mencari = parseNonNegInt(body.mencari);
  const rata_masa_tunggu = parseOptionalFloat(body.rata_masa_tunggu);

  return {
    program_studi,
    tahun_lulus,
    bekerja,
    wirausaha,
    studi,
    mencari,
    rata_masa_tunggu
  };
};

const validatePayload = (data) => {
  if (!data.program_studi) {
    return 'Nama program studi wajib diisi.';
  }
  if (Number.isNaN(data.tahun_lulus) || data.tahun_lulus < 1990 || data.tahun_lulus > 2100) {
    return 'Tahun lulus tidak valid (1990–2100).';
  }
  if (
    Number.isNaN(data.bekerja) ||
    Number.isNaN(data.wirausaha) ||
    Number.isNaN(data.studi) ||
    Number.isNaN(data.mencari)
  ) {
    return 'Jumlah Bekerja, Wirausaha, Studi, dan Mencari harus bilangan bulat >= 0.';
  }
  if (Number.isNaN(data.rata_masa_tunggu)) {
    return 'Rata-rata masa tunggu harus berupa angka >= 0.';
  }
  return null;
};

// GET semua rekap (opsional ?tahun=2026)
router.get('/', async (req, res) => {
  try {
    const { tahun } = req.query;
    if (tahun && tahun !== 'Semua') {
      const yr = Number(tahun);
      if (!Number.isInteger(yr)) {
        return res.status(400).json({ message: 'Parameter tahun tidak valid.' });
      }
      const [rows] = await db.query(
        'SELECT * FROM rekap_tracer_prodi WHERE tahun_lulus = ? ORDER BY program_studi ASC',
        [yr]
      );
      return res.json(rows);
    }

    const [rows] = await db.query(
      'SELECT * FROM rekap_tracer_prodi ORDER BY tahun_lulus DESC, program_studi ASC'
    );
    return res.json(rows);
  } catch (err) {
    console.error('GET /api/rekap-tracer error:', err);
    return res.status(500).json({ message: 'Gagal mengambil data rekapitulasi responden.' });
  }
});

// POST tambah baris rekapitulasi
router.post('/', async (req, res) => {
  const data = normalizePayload(req.body);
  const validationError = validatePayload(data);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO rekap_tracer_prodi
        (program_studi, tahun_lulus, bekerja, wirausaha, studi, mencari, rata_masa_tunggu)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.program_studi,
        data.tahun_lulus,
        data.bekerja,
        data.wirausaha,
        data.studi,
        data.mencari,
        data.rata_masa_tunggu
      ]
    );
    const [rows] = await db.query(
      'SELECT * FROM rekap_tracer_prodi WHERE id = ?',
      [result.insertId]
    );
    return res.status(201).json({
      message: 'Rekapitulasi responden berhasil ditambahkan.',
      data: rows[0]
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Program studi pada tahun lulus tersebut sudah ada. Silakan edit baris yang ada.'
      });
    }
    console.error('POST /api/rekap-tracer error:', err);
    return res.status(500).json({ message: 'Gagal menambahkan rekapitulasi responden.' });
  }
});

// PUT ubah baris rekapitulasi
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID tidak valid.' });
  }

  const data = normalizePayload(req.body);
  const validationError = validatePayload(data);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  try {
    const [result] = await db.query(
      `UPDATE rekap_tracer_prodi
       SET program_studi = ?, tahun_lulus = ?, bekerja = ?, wirausaha = ?,
           studi = ?, mencari = ?, rata_masa_tunggu = ?
       WHERE id = ?`,
      [
        data.program_studi,
        data.tahun_lulus,
        data.bekerja,
        data.wirausaha,
        data.studi,
        data.mencari,
        data.rata_masa_tunggu,
        id
      ]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Data rekapitulasi tidak ditemukan.' });
    }
    const [rows] = await db.query('SELECT * FROM rekap_tracer_prodi WHERE id = ?', [id]);
    return res.json({
      message: 'Rekapitulasi responden berhasil diperbarui.',
      data: rows[0]
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Program studi pada tahun lulus tersebut sudah ada di baris lain.'
      });
    }
    console.error('PUT /api/rekap-tracer error:', err);
    return res.status(500).json({ message: 'Gagal memperbarui rekapitulasi responden.' });
  }
});

// DELETE hapus baris rekapitulasi
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID tidak valid.' });
  }

  try {
    const [result] = await db.query('DELETE FROM rekap_tracer_prodi WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Data rekapitulasi tidak ditemukan.' });
    }
    return res.json({ message: 'Data rekapitulasi berhasil dihapus.' });
  } catch (err) {
    console.error('DELETE /api/rekap-tracer error:', err);
    return res.status(500).json({ message: 'Gagal menghapus data rekapitulasi.' });
  }
});

module.exports = router;