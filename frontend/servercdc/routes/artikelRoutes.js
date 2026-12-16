const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. READ ALL - Ambil semua artikel (mendukung filter ?kategori=... & ?status=...)
router.get('/', async (req, res) => {
  try {
    const { status, kategori } = req.query;

    // Karena tabel belum memiliki kolom status, anggap semua data berstatus 'Published'
    if (status && status !== 'Semua' && status !== 'Published') {
      return res.status(200).json([]);
    }

    let query = `
      SELECT 
        id_artikel,
        judul,
        kategori,
        ringkasan,
        isi_artikel,
        gambar,
        penulis,
        waktu_baca,
        DATE_FORMAT(tanggal_posting, '%Y-%m-%d') AS tanggal_posting,
        'Published' AS status,
        0 AS pembaca
      FROM tips_artikel
      WHERE 1=1
    `;
    const params = [];

    if (kategori && kategori !== 'Semua') {
      query += ' AND kategori = ?';
      params.push(kategori);
    }

    query += ' ORDER BY tanggal_posting DESC, id_artikel DESC';

    const [rows] = await db.query(query, params);
    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data artikel', error: error.message });
  }
});

// 2. READ ONE - Ambil detail 1 artikel berdasarkan id_artikel
router.get('/:id', async (req, res) => {
  try {
    const sql = `
      SELECT 
        id_artikel,
        judul,
        kategori,
        ringkasan,
        isi_artikel,
        gambar,
        penulis,
        waktu_baca,
        DATE_FORMAT(tanggal_posting, '%Y-%m-%d') AS tanggal_posting,
        'Published' AS status,
        0 AS pembaca
      FROM tips_artikel
      WHERE id_artikel = ?
    `;
    const [rows] = await db.query(sql, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Artikel tidak ditemukan' });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
});

// 3. PATCH PEMBACA - Endpoint penyesuaian agar tombol "Baca Selengkapnya" tidak error
router.patch('/:id/pembaca', async (req, res) => {
  res.status(200).json({ message: 'Artikel dibaca' });
});

// 4. CREATE - Tambah artikel baru sesuai 9 kolom tabel tips_artikel
router.post('/', async (req, res) => {
  try {
    const {
      judul,
      kategori,
      ringkasan,
      isi_artikel,
      gambar,
      penulis,
      waktu_baca,
      tanggal_posting,
    } = req.body;

    if (!judul || !kategori || !ringkasan || !isi_artikel || !penulis || !tanggal_posting) {
      return res.status(400).json({ message: 'Field wajib belum lengkap!' });
    }

    // Kolom gambar mendukung NULL di phpMyAdmin; waktu_baca maksimal varchar(20)
    const finalGambar = gambar && gambar.trim() !== '' ? gambar.trim() : null;
    const finalWaktuBaca = (waktu_baca && waktu_baca.trim() !== '' ? waktu_baca.trim() : '4 menit baca').slice(0, 20);

    const sql = `
      INSERT INTO tips_artikel 
        (judul, kategori, ringkasan, isi_artikel, gambar, penulis, waktu_baca, tanggal_posting)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      judul.trim(),
      kategori.trim(),
      ringkasan.trim(),
      isi_artikel.trim(),
      finalGambar,
      penulis.trim(),
      finalWaktuBaca,
      tanggal_posting,
    ];

    const [result] = await db.query(sql, values);

    res.status(201).json({
      message: 'Artikel berhasil ditambahkan',
      data: {
        id_artikel: result.insertId,
        judul: judul.trim(),
        kategori: kategori.trim(),
        ringkasan: ringkasan.trim(),
        isi_artikel: isi_artikel.trim(),
        gambar: finalGambar,
        penulis: penulis.trim(),
        waktu_baca: finalWaktuBaca,
        tanggal_posting,
        status: 'Published',
        pembaca: 0,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambah artikel', error: error.message });
  }
});

// 5. UPDATE - Edit artikel berdasarkan id_artikel
router.put('/:id', async (req, res) => {
  try {
    const {
      judul,
      kategori,
      ringkasan,
      isi_artikel,
      gambar,
      penulis,
      waktu_baca,
      tanggal_posting,
    } = req.body;

    if (!judul || !kategori || !ringkasan || !isi_artikel || !penulis || !tanggal_posting) {
      return res.status(400).json({ message: 'Field wajib belum lengkap!' });
    }

    const finalGambar = gambar && gambar.trim() !== '' ? gambar.trim() : null;
    const finalWaktuBaca = (waktu_baca && waktu_baca.trim() !== '' ? waktu_baca.trim() : '4 menit baca').slice(0, 20);

    const sql = `
      UPDATE tips_artikel SET
        judul = ?,
        kategori = ?,
        ringkasan = ?,
        isi_artikel = ?,
        gambar = ?,
        penulis = ?,
        waktu_baca = ?,
        tanggal_posting = ?
      WHERE id_artikel = ?
    `;

    const values = [
      judul.trim(),
      kategori.trim(),
      ringkasan.trim(),
      isi_artikel.trim(),
      finalGambar,
      penulis.trim(),
      finalWaktuBaca,
      tanggal_posting,
      req.params.id,
    ];

    const [result] = await db.query(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Artikel tidak ditemukan' });
    }

    res.status(200).json({
      message: 'Artikel berhasil diperbarui',
      data: {
        id_artikel: Number(req.params.id),
        judul: judul.trim(),
        kategori: kategori.trim(),
        ringkasan: ringkasan.trim(),
        isi_artikel: isi_artikel.trim(),
        gambar: finalGambar,
        penulis: penulis.trim(),
        waktu_baca: finalWaktuBaca,
        tanggal_posting,
        status: 'Published',
        pembaca: 0,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal memperbarui artikel', error: error.message });
  }
});

// 6. DELETE - Hapus artikel
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM tips_artikel WHERE id_artikel = ?', [
      req.params.id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Artikel tidak ditemukan' });
    }

    res.status(200).json({ message: 'Artikel berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus artikel', error: error.message });
  }
});

module.exports = router;