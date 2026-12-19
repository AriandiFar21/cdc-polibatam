const express = require('express');
const router = express.Router();
const db = require('../config/db');

const normalizeStatus = (val) => {
  const s = String(val ?? '').trim().toLowerCase();
  if (s === 'tutup' || s === 'ditutup') return 'Ditutup';
  if (s === 'aktif' || s === 'dibuka' || s === '') return 'Dibuka';
  return null;
};

const pickText = (...vals) => {
  for (const v of vals) {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      return String(v).trim();
    }
  }
  return '';
};

// 1. READ ALL - Ambil semua data lowongan (mendukung ?status=Aktif / Dibuka / Tutup / Ditutup)
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    let query = 'SELECT * FROM lowongan';
    const params = [];

    if (status && status !== 'Semua') {
      const normalized = normalizeStatus(status);
      query += ' WHERE status_lowongan = ?';
      params.push(normalized || String(status).trim());
    }

    query += ' ORDER BY id_lowongan DESC';

    const [rows] = await db.query(query, params);
    return res.status(200).json(rows);
  } catch (error) {
    console.error('Error GET /lowongan:', error);
    return res.status(500).json({
      message: 'Gagal mengambil data lowongan',
      error: error.message,
    });
  }
});

// 2. READ ONE - Ambil detail 1 lowongan berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM lowongan WHERE id_lowongan = ?',
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Lowongan tidak ditemukan' });
    }
    return res.status(200).json(rows[0]);
  } catch (error) {
    console.error('Error GET /lowongan/:id:', error);
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message,
    });
  }
});

// 3. CREATE - Tambah lowongan baru
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};

    const judul_lowongan = pickText(body.judul_lowongan, body.posisi);
    const nama_perusahaan = pickText(body.nama_perusahaan, body.perusahaan);
    const logo_foto = pickText(body.logo_foto, body.logo);
    const kawasan_industri = pickText(body.kawasan_industri, body.lokasi);
    const sistem_kerja = pickText(body.sistem_kerja, body.tipe);
    const deskripsi = pickText(body.deskripsi);
    const link_portal = pickText(
      body.link_portal,
      body.linkEksternal,
      body.link_eksternal
    );
    const status_lowongan = normalizeStatus(
      body.status_lowongan ?? body.status
    );

    if (
      !judul_lowongan ||
      !nama_perusahaan ||
      !kawasan_industri ||
      !sistem_kerja ||
      !deskripsi ||
      !link_portal
    ) {
      return res.status(400).json({
        message:
          'Field wajib belum lengkap! (Judul, perusahaan, kawasan industri, sistem kerja, deskripsi, dan link portal)',
      });
    }

    if (!status_lowongan) {
      return res.status(400).json({
        message: 'Status lowongan harus Dibuka atau Ditutup',
      });
    }

    const sql = `
      INSERT INTO lowongan
        (judul_lowongan, nama_perusahaan, logo_foto, kawasan_industri, sistem_kerja, deskripsi, status_lowongan, link_portal)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      judul_lowongan,
      nama_perusahaan,
      logo_foto,
      kawasan_industri,
      sistem_kerja,
      deskripsi,
      status_lowongan,
      link_portal,
    ];

    const [result] = await db.query(sql, values);

    return res.status(201).json({
      message: 'Lowongan berhasil ditambahkan',
      data: {
        id_lowongan: result.insertId,
        judul_lowongan,
        nama_perusahaan,
        logo_foto,
        kawasan_industri,
        sistem_kerja,
        deskripsi,
        status_lowongan,
        link_portal,
      },
    });
  } catch (error) {
    console.error('Error POST /lowongan:', error);
    return res.status(500).json({
      message: 'Gagal menambah lowongan',
      error: error.message,
    });
  }
});

// 4. UPDATE - Edit data lowongan atau ubah status Dibuka/Ditutup
router.put('/:id', async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT * FROM lowongan WHERE id_lowongan = ?',
      [req.params.id]
    );
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Lowongan tidak ditemukan' });
    }

    const prev = existing[0];
    const body = req.body || {};

    const judul_lowongan =
      body.judul_lowongan !== undefined || body.posisi !== undefined
        ? pickText(body.judul_lowongan, body.posisi)
        : prev.judul_lowongan;
    const nama_perusahaan =
      body.nama_perusahaan !== undefined || body.perusahaan !== undefined
        ? pickText(body.nama_perusahaan, body.perusahaan)
        : prev.nama_perusahaan;
    const logo_foto =
      body.logo_foto !== undefined || body.logo !== undefined
        ? pickText(body.logo_foto, body.logo)
        : prev.logo_foto;
    const kawasan_industri =
      body.kawasan_industri !== undefined || body.lokasi !== undefined
        ? pickText(body.kawasan_industri, body.lokasi)
        : prev.kawasan_industri;
    const sistem_kerja =
      body.sistem_kerja !== undefined || body.tipe !== undefined
        ? pickText(body.sistem_kerja, body.tipe)
        : prev.sistem_kerja;
    const deskripsi =
      body.deskripsi !== undefined ? pickText(body.deskripsi) : prev.deskripsi;
    const link_portal =
      body.link_portal !== undefined ||
      body.linkEksternal !== undefined ||
      body.link_eksternal !== undefined
        ? pickText(body.link_portal, body.linkEksternal, body.link_eksternal)
        : prev.link_portal;
    const status_lowongan =
      body.status_lowongan !== undefined || body.status !== undefined
        ? normalizeStatus(body.status_lowongan ?? body.status)
        : prev.status_lowongan;

    if (
      !judul_lowongan ||
      !nama_perusahaan ||
      !kawasan_industri ||
      !sistem_kerja ||
      !deskripsi ||
      !link_portal
    ) {
      return res.status(400).json({
        message: 'Field wajib belum lengkap!',
      });
    }

    if (!status_lowongan) {
      return res.status(400).json({
        message: 'Status lowongan harus Dibuka atau Ditutup',
      });
    }

    const sql = `
      UPDATE lowongan SET
        judul_lowongan = ?,
        nama_perusahaan = ?,
        logo_foto = ?,
        kawasan_industri = ?,
        sistem_kerja = ?,
        deskripsi = ?,
        status_lowongan = ?,
        link_portal = ?
      WHERE id_lowongan = ?
    `;

    const values = [
      judul_lowongan,
      nama_perusahaan,
      logo_foto,
      kawasan_industri,
      sistem_kerja,
      deskripsi,
      status_lowongan,
      link_portal,
      req.params.id,
    ];

    await db.query(sql, values);

    return res.status(200).json({
      message: 'Lowongan berhasil diperbarui',
      data: {
        id_lowongan: Number(req.params.id),
        judul_lowongan,
        nama_perusahaan,
        logo_foto,
        kawasan_industri,
        sistem_kerja,
        deskripsi,
        status_lowongan,
        link_portal,
      },
    });
  } catch (error) {
    console.error('Error PUT /lowongan/:id:', error);
    return res.status(500).json({
      message: 'Gagal memperbarui lowongan',
      error: error.message,
    });
  }
});

// 5. DELETE - Hapus lowongan
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM lowongan WHERE id_lowongan = ?',
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Lowongan tidak ditemukan' });
    }

    return res.status(200).json({ message: 'Lowongan berhasil dihapus' });
  } catch (error) {
    console.error('Error DELETE /lowongan/:id:', error);
    return res.status(500).json({
      message: 'Gagal menghapus lowongan',
      error: error.message,
    });
  }
});

module.exports = router;