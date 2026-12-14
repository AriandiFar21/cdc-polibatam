const express = require('express');
const router = express.Router();
const db = require('../config/db');

const DEFAULT_IMG =
  'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=150';

// 1. READ ALL - Ambil semua data lowongan magang (mendukung filter ?status=Aktif)
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT 
        id_magang AS id,
        judul_magang AS judul,
        nama_mitra AS mitra,
        kawasan_industri AS lokasi,
        sistem_magang AS subLokasi,
        skema_magang AS skema,
        periode_magang AS periode,
        target_jurusan AS prodi,
        kuota,
        status_magang AS status,
        link_pendaftara AS linkPendaftaran,
        logo_magang AS img
      FROM informasi_lowongan
    `;
    const params = [];

    if (status) {
      query += ' WHERE status_magang = ?';
      params.push(status);
    }

    query += ' ORDER BY id_magang DESC';

    const [rows] = await db.query(query, params);
    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data lowongan magang', error: error.message });
  }
});

// 2. READ ONE - Ambil detail 1 lowongan magang berdasarkan id_magang
router.get('/:id', async (req, res) => {
  try {
    const sql = `
      SELECT 
        id_magang AS id,
        judul_magang AS judul,
        nama_mitra AS mitra,
        kawasan_industri AS lokasi,
        sistem_magang AS subLokasi,
        skema_magang AS skema,
        periode_magang AS periode,
        target_jurusan AS prodi,
        kuota,
        status_magang AS status,
        link_pendaftara AS linkPendaftaran,
        logo_magang AS img
      FROM informasi_lowongan
      WHERE id_magang = ?
    `;
    const [rows] = await db.query(sql, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Lowongan magang tidak ditemukan' });
    }
    res.status(200).json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
});

// 3. CREATE - Tambah lowongan magang baru dari halaman Admin
router.post('/', async (req, res) => {
  try {
    const {
      judul,
      mitra,
      lokasi,
      subLokasi,
      skema,
      periode,
      prodi,
      kuota,
      status,
      linkPendaftaran,
      img,
    } = req.body;

    if (!judul || !mitra || !skema || !periode || !prodi || !linkPendaftaran) {
      return res.status(400).json({ message: 'Field wajib belum lengkap!' });
    }

    const finalImg = img && img.trim() !== '' ? img.trim() : DEFAULT_IMG;
    const finalStatus = status || 'Aktif';

    const sql = `
      INSERT INTO informasi_lowongan 
        (judul_magang, nama_mitra, kawasan_industri, sistem_magang, skema_magang, periode_magang, target_jurusan, kuota, status_magang, link_pendaftara, logo_magang) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      judul.trim(),
      mitra.trim(),
      lokasi || 'Batamindo Industrial Park',
      subLokasi || '',
      skema,
      periode.trim(),
      prodi.trim(),
      kuota || '',
      finalStatus,
      linkPendaftaran.trim(),
      finalImg,
    ];

    const [result] = await db.query(sql, values);

    res.status(201).json({
      message: 'Lowongan magang berhasil ditambahkan',
      data: {
        id: result.insertId,
        judul: judul.trim(),
        mitra: mitra.trim(),
        lokasi: lokasi || 'Batamindo Industrial Park',
        subLokasi: subLokasi || '',
        skema,
        periode: periode.trim(),
        prodi: prodi.trim(),
        kuota: kuota || '',
        status: finalStatus,
        linkPendaftaran: linkPendaftaran.trim(),
        img: finalImg,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambah lowongan magang', error: error.message });
  }
});

// 4. UPDATE - Edit data lowongan magang
router.put('/:id', async (req, res) => {
  try {
    const {
      judul,
      mitra,
      lokasi,
      subLokasi,
      skema,
      periode,
      prodi,
      kuota,
      status,
      linkPendaftaran,
      img,
    } = req.body;

    if (!judul || !mitra || !skema || !periode || !prodi || !linkPendaftaran) {
      return res.status(400).json({ message: 'Field wajib belum lengkap!' });
    }

    const finalImg = img && img.trim() !== '' ? img.trim() : DEFAULT_IMG;
    const finalStatus = status || 'Aktif';

    const sql = `
      UPDATE informasi_lowongan SET 
        judul_magang = ?,
        nama_mitra = ?,
        kawasan_industri = ?,
        sistem_magang = ?,
        skema_magang = ?,
        periode_magang = ?,
        target_jurusan = ?,
        kuota = ?,
        status_magang = ?,
        link_pendaftara = ?,
        logo_magang = ?
      WHERE id_magang = ?
    `;

    const values = [
      judul.trim(),
      mitra.trim(),
      lokasi || 'Batamindo Industrial Park',
      subLokasi || '',
      skema,
      periode.trim(),
      prodi.trim(),
      kuota || '',
      finalStatus,
      linkPendaftaran.trim(),
      finalImg,
      req.params.id,
    ];

    const [result] = await db.query(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Lowongan magang tidak ditemukan' });
    }

    res.status(200).json({
      message: 'Lowongan magang berhasil diperbarui',
      data: {
        id: Number(req.params.id),
        judul: judul.trim(),
        mitra: mitra.trim(),
        lokasi: lokasi || 'Batamindo Industrial Park',
        subLokasi: subLokasi || '',
        skema,
        periode: periode.trim(),
        prodi: prodi.trim(),
        kuota: kuota || '',
        status: finalStatus,
        linkPendaftaran: linkPendaftaran.trim(),
        img: finalImg,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal memperbarui lowongan magang', error: error.message });
  }
});

// 5. DELETE - Hapus lowongan magang
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM informasi_lowongan WHERE id_magang = ?', [
      req.params.id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Lowongan magang tidak ditemukan' });
    }

    res.status(200).json({ message: 'Lowongan magang berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus lowongan magang', error: error.message });
  }
});

module.exports = router;