const express = require('express');
const router = express.Router();
const db = require('../config/db');

const DEFAULT_IMG =
  'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=150';

const cleanText = (val, fallback = '') =>
  val !== undefined && val !== null && String(val).trim() !== ''
    ? String(val).trim()
    : fallback;

// Konversi status Frontend ('Aktif' | 'Tutup') <-> Database ENUM ('Dibuka' | 'Ditutup')
const toDbStatus = (status) => {
  const normalized = String(status || '').trim().toLowerCase();
  return normalized === 'tutup' || normalized === 'ditutup' ? 'Ditutup' : 'Dibuka';
};

const toFrontendStatus = (dbStatus) => {
  if (dbStatus === 'Dibuka') return 'Aktif';
  if (dbStatus === 'Ditutup') return 'Tutup';
  return dbStatus;
};

const SELECT_FIELDS = `
  SELECT
    id_magang AS id,
    COALESCE(judul_magang, '') AS judul,
    COALESCE(nama_mitra, '') AS mitra,
    COALESCE(kawasan_industri, '') AS lokasi,
    COALESCE(sistem_magang, '') AS subLokasi,
    COALESCE(skema_magang, '') AS skema,
    COALESCE(periode_magang, '') AS periode,
    COALESCE(target_jurusan, '') AS prodi,
    COALESCE(kuota, '') AS kuota,
    CASE
      WHEN status_magang = 'Dibuka' THEN 'Aktif'
      WHEN status_magang = 'Ditutup' THEN 'Tutup'
      ELSE COALESCE(status_magang, 'Aktif')
    END AS status,
    COALESCE(link_pendaftaran, '') AS linkPendaftaran,
    COALESCE(NULLIF(logo_magang, ''), ?) AS img
  FROM informasi_lowongan
`;

// 1. READ ALL - Ambil semua lowongan magang (mendukung ?status=Aktif dan ?skema=...)
router.get('/', async (req, res) => {
  try {
    const { status, skema } = req.query;
    let query = `${SELECT_FIELDS} WHERE 1=1`;
    const params = [DEFAULT_IMG];

    if (status && status !== 'Semua') {
      query += ' AND status_magang = ?';
      params.push(toDbStatus(status));
    }

    if (skema && skema !== 'Semua') {
      query += ' AND skema_magang = ?';
      params.push(String(skema).trim());
    }

    query += ' ORDER BY id_magang DESC';

    const [rows] = await db.query(query, params);
    return res.status(200).json(rows);
  } catch (error) {
    console.error('Error GET /magang:', error);
    return res.status(500).json({
      message: 'Gagal mengambil data lowongan magang',
      error: error.message,
    });
  }
});

// 2. READ ONE - Detail 1 lowongan magang berdasarkan id_magang
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      `${SELECT_FIELDS} WHERE id_magang = ?`,
      [DEFAULT_IMG, req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Lowongan magang tidak ditemukan' });
    }

    return res.status(200).json(rows[0]);
  } catch (error) {
    console.error('Error GET /magang/:id:', error);
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message,
    });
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
      prodi,
      periode,
      kuota,
      linkPendaftaran,
      status,
      img,
    } = req.body;

    const finalJudul = cleanText(judul);
    const finalMitra = cleanText(mitra);
    const finalSkema =
      cleanText(skema) === 'Magang Mandiri' ? 'Magang Mandiri' : 'Magang Kerja Sama';
    const finalProdi = cleanText(prodi);
    const finalPeriode = cleanText(periode, 'Sesuai aturan perusahaan');
    const finalLink = cleanText(linkPendaftaran);

    if (!finalJudul || !finalMitra || !finalProdi || !finalPeriode || !finalLink) {
      return res.status(400).json({
        message: 'Judul, mitra, prodi, periode, dan link pendaftaran wajib diisi!',
      });
    }

    const finalLokasi = cleanText(lokasi, 'Batamindo Industrial Park');
    const finalSubLokasi = cleanText(subLokasi);
    const finalKuota = cleanText(kuota);
    const dbStatus = toDbStatus(status);
    const finalImg = cleanText(img, DEFAULT_IMG);

    const sql = `
      INSERT INTO informasi_lowongan
        (judul_magang, nama_mitra, kawasan_industri, sistem_magang, skema_magang, periode_magang, target_jurusan, kuota, status_magang, link_pendaftaran, logo_magang)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      finalJudul,
      finalMitra,
      finalLokasi,
      finalSubLokasi,
      finalSkema,
      finalPeriode,
      finalProdi,
      finalKuota,
      dbStatus,
      finalLink,
      finalImg,
    ];

    const [result] = await db.query(sql, values);

    return res.status(201).json({
      message: 'Lowongan magang berhasil ditambahkan',
      data: {
        id: result.insertId,
        judul: finalJudul,
        mitra: finalMitra,
        lokasi: finalLokasi,
        subLokasi: finalSubLokasi,
        skema: finalSkema,
        prodi: finalProdi,
        periode: finalPeriode,
        kuota: finalKuota,
        status: toFrontendStatus(dbStatus),
        linkPendaftaran: finalLink,
        img: finalImg,
      },
    });
  } catch (error) {
    console.error('Error POST /magang:', error);
    return res.status(500).json({
      message: 'Gagal menambah lowongan magang',
      error: error.message,
    });
  }
});

// 4. UPDATE - Edit lowongan magang berdasarkan id_magang
router.put('/:id', async (req, res) => {
  try {
    const {
      judul,
      mitra,
      lokasi,
      subLokasi,
      skema,
      prodi,
      periode,
      kuota,
      linkPendaftaran,
      status,
      img,
    } = req.body;

    const finalJudul = cleanText(judul);
    const finalMitra = cleanText(mitra);
    const finalSkema =
      cleanText(skema) === 'Magang Mandiri' ? 'Magang Mandiri' : 'Magang Kerja Sama';
    const finalProdi = cleanText(prodi);
    const finalPeriode = cleanText(periode, 'Sesuai aturan perusahaan');
    const finalLink = cleanText(linkPendaftaran);

    if (!finalJudul || !finalMitra || !finalProdi || !finalPeriode || !finalLink) {
      return res.status(400).json({
        message: 'Judul, mitra, prodi, periode, dan link pendaftaran wajib diisi!',
      });
    }

    const finalLokasi = cleanText(lokasi, 'Batamindo Industrial Park');
    const finalSubLokasi = cleanText(subLokasi);
    const finalKuota = cleanText(kuota);
    const dbStatus = toDbStatus(status);
    const finalImg = cleanText(img, DEFAULT_IMG);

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
        link_pendaftaran = ?,
        logo_magang = ?
      WHERE id_magang = ?
    `;

    const values = [
      finalJudul,
      finalMitra,
      finalLokasi,
      finalSubLokasi,
      finalSkema,
      finalPeriode,
      finalProdi,
      finalKuota,
      dbStatus,
      finalLink,
      finalImg,
      req.params.id,
    ];

    const [result] = await db.query(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Lowongan magang tidak ditemukan' });
    }

    return res.status(200).json({
      message: 'Lowongan magang berhasil diperbarui',
      data: {
        id: Number(req.params.id),
        judul: finalJudul,
        mitra: finalMitra,
        lokasi: finalLokasi,
        subLokasi: finalSubLokasi,
        skema: finalSkema,
        prodi: finalProdi,
        periode: finalPeriode,
        kuota: finalKuota,
        status: toFrontendStatus(dbStatus),
        linkPendaftaran: finalLink,
        img: finalImg,
      },
    });
  } catch (error) {
    console.error('Error PUT /magang/:id:', error);
    return res.status(500).json({
      message: 'Gagal memperbarui lowongan magang',
      error: error.message,
    });
  }
});

// 5. DELETE - Hapus lowongan magang berdasarkan id_magang
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM informasi_lowongan WHERE id_magang = ?',
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Lowongan magang tidak ditemukan' });
    }

    return res.status(200).json({ message: 'Lowongan magang berhasil dihapus' });
  } catch (error) {
    console.error('Error DELETE /magang/:id:', error);
    return res.status(500).json({
      message: 'Gagal menghapus lowongan magang',
      error: error.message,
    });
  }
});

module.exports = router;