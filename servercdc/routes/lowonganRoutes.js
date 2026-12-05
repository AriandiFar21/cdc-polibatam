const express = require('express');
const router = express.Router();
const db = require('../config/db');

const DEFAULT_IMG =
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=150';

// Helper konversi status Frontend <-> Database ENUM ('Dibuka' | 'Ditutup')
const toDbStatus = (status) => (status === 'Ditutup' ? 'Ditutup' : 'Dibuka');
const toFrontendStatus = (dbStatus) => (dbStatus === 'Dibuka' ? 'Aktif' : dbStatus);

// 1. READ ALL - Ambil semua data lowongan (mendukung filter ?status=Aktif atau ?status=Ditutup)
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT 
        id_lowongan AS id,
        judul_lowongan AS judul,
        nama_perusahaan AS perusahaan,
        logo_foto AS img,
        kawasan_industri AS lokasi,
        sistem_kerja AS subLokasi,
        deskripsi,
        CASE 
          WHEN status_lowongan = 'Dibuka' THEN 'Aktif' 
          ELSE status_lowongan 
        END AS status,
        link_portal AS link
      FROM lowongan
    `;
    const params = [];

    if (status) {
      query += ' WHERE status_lowongan = ?';
      params.push(toDbStatus(status));
    }

    query += ' ORDER BY id_lowongan DESC';

    const [rows] = await db.query(query, params);
    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data lowongan', error: error.message });
  }
});

// 2. READ ONE - Ambil detail 1 lowongan berdasarkan id_lowongan
router.get('/:id', async (req, res) => {
  try {
    const sql = `
      SELECT 
        id_lowongan AS id,
        judul_lowongan AS judul,
        nama_perusahaan AS perusahaan,
        logo_foto AS img,
        kawasan_industri AS lokasi,
        sistem_kerja AS subLokasi,
        deskripsi,
        CASE 
          WHEN status_lowongan = 'Dibuka' THEN 'Aktif' 
          ELSE status_lowongan 
        END AS status,
        link_portal AS link
      FROM lowongan
      WHERE id_lowongan = ?
    `;
    const [rows] = await db.query(sql, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Lowongan tidak ditemukan' });
    }
    res.status(200).json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
});

// 3. CREATE - Tambah lowongan baru dari halaman Admin
router.post('/', async (req, res) => {
  try {
    const {
      judul,
      perusahaan,
      lokasi,
      subLokasi,
      deskripsi,
      link,
      status,
      img,
    } = req.body;

    if (!judul || !perusahaan || !deskripsi) {
      return res.status(400).json({ message: 'Judul, perusahaan, dan deskripsi wajib diisi!' });
    }

    const dbStatus = toDbStatus(status);
    const finalImg = img && img.trim() !== '' ? img.trim() : DEFAULT_IMG;
    const finalLink = link && link.trim() !== '' ? link.trim() : '#';

    const sql = `
      INSERT INTO lowongan 
        (judul_lowongan, nama_perusahaan, logo_foto, kawasan_industri, sistem_kerja, deskripsi, status_lowongan, link_portal) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      judul.trim(),
      perusahaan.trim(),
      finalImg,
      lokasi || '',
      subLokasi || '',
      deskripsi,
      dbStatus,
      finalLink,
    ];

    const [result] = await db.query(sql, values);

    res.status(201).json({
      message: 'Lowongan berhasil ditambahkan',
      data: {
        id: result.insertId,
        judul: judul.trim(),
        perusahaan: perusahaan.trim(),
        img: finalImg,
        lokasi: lokasi || '',
        subLokasi: subLokasi || '',
        deskripsi,
        status: toFrontendStatus(dbStatus),
        link: finalLink,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambah lowongan', error: error.message });
  }
});

// 4. UPDATE - Edit data lowongan berdasarkan id_lowongan
router.put('/:id', async (req, res) => {
  try {
    const {
      judul,
      perusahaan,
      lokasi,
      subLokasi,
      deskripsi,
      link,
      status,
      img,
    } = req.body;

    if (!judul || !perusahaan || !deskripsi) {
      return res.status(400).json({ message: 'Judul, perusahaan, dan deskripsi wajib diisi!' });
    }

    const dbStatus = toDbStatus(status);
    const finalImg = img && img.trim() !== '' ? img.trim() : DEFAULT_IMG;
    const finalLink = link && link.trim() !== '' ? link.trim() : '#';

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
      judul.trim(),
      perusahaan.trim(),
      finalImg,
      lokasi || '',
      subLokasi || '',
      deskripsi,
      dbStatus,
      finalLink,
      req.params.id,
    ];

    const [result] = await db.query(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Lowongan tidak ditemukan' });
    }

    res.status(200).json({
      message: 'Lowongan berhasil diperbarui',
      data: {
        id: Number(req.params.id),
        judul: judul.trim(),
        perusahaan: perusahaan.trim(),
        img: finalImg,
        lokasi: lokasi || '',
        subLokasi: subLokasi || '',
        deskripsi,
        status: toFrontendStatus(dbStatus),
        link: finalLink,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal memperbarui lowongan', error: error.message });
  }
});

// 5. DELETE - Hapus lowongan berdasarkan id_lowongan
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM lowongan WHERE id_lowongan = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Lowongan tidak ditemukan' });
    }

    res.status(200).json({ message: 'Lowongan berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus lowongan', error: error.message });
  }
});

module.exports = router;