const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db');

const SELECT_COLUMNS = `
  id_artikel,
  judul,
  kategori,
  ringkasan,
  isi_artikel,
  gambar,
  penulis,
  waktu_baca,
  DATE_FORMAT(tanggal_posting, '%Y-%m-%d') AS tanggal_posting,
  status,
  pembaca
`;

const VALID_STATUS = ['Published', 'Review', 'Draft'];
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

// Folder penyimpanan foto artikel
const UPLOAD_DIR = path.join(__dirname, '../uploads/artikel');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXT.includes(ext) ? ext : '.jpg';
    cb(null, `artikel-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Maks 5 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_MIME.includes(file.mimetype) && ALLOWED_EXT.includes(ext)) {
      return cb(null, true);
    }
    return cb(new Error('Format foto harus JPG, JPEG, PNG, WEBP, atau GIF.'));
  },
});

// Wrapper agar error multer dikembalikan sebagai JSON (bukan HTML)
const uploadGambar = (req, res, next) => {
  if (!req.is('multipart/form-data')) return next();
  upload.single('gambar_file')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Ukuran foto maksimal 5 MB.' });
      }
      return res.status(400).json({ message: `Upload gagal: ${err.message}` });
    }
    return res.status(400).json({ message: err.message || 'File foto tidak valid.' });
  });
};

const deleteLocalImage = (gambarPath) => {
  if (!gambarPath || typeof gambarPath !== 'string') return;
  if (!gambarPath.startsWith('/uploads/artikel/')) return;
  const filename = path.basename(gambarPath);
  const fullPath = path.resolve(UPLOAD_DIR, filename);
  if (!fullPath.startsWith(path.resolve(UPLOAD_DIR) + path.sep)) return;
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (err) {
      console.warn('Gagal menghapus file foto lama:', err.message);
    }
  }
};

const normalizeDate = (val) => {
  if (!val) return new Date().toISOString().split('T')[0];
  return String(val).slice(0, 10);
};

const normalizeStatus = (val) => {
  const s = String(val || '').trim();
  const match = VALID_STATUS.find((v) => v.toLowerCase() === s.toLowerCase());
  return match || 'Published';
};

const stripHtml = (str) =>
  String(str || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// GET semua artikel (mendukung filter ?status=Published & ?kategori=...)
router.get('/', async (req, res) => {
  try {
    const { status, kategori } = req.query;
    let query = `SELECT ${SELECT_COLUMNS} FROM tips_artikel WHERE 1=1`;
    const params = [];

    if (status && status !== 'Semua') {
      query += ' AND LOWER(status) = LOWER(?)';
      params.push(String(status).trim());
    }

    if (kategori && kategori !== 'Semua') {
      query += ' AND LOWER(kategori) = LOWER(?)';
      params.push(String(kategori).trim());
    }

    query += ' ORDER BY id_artikel DESC';

    const [rows] = await db.query(query, params);
    return res.json(rows);
  } catch (err) {
    console.error('Error GET /artikel:', err);
    return res.status(500).json({
      message: 'Gagal mengambil data artikel',
      error: err.message,
    });
  }
});

// GET detail artikel berdasarkan id_artikel
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ${SELECT_COLUMNS} FROM tips_artikel WHERE id_artikel = ? LIMIT 1`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Artikel tidak ditemukan' });
    }

    return res.json(rows[0]);
  } catch (err) {
    console.error('Error GET /artikel/:id:', err);
    return res.status(500).json({
      message: 'Gagal mengambil detail artikel',
      error: err.message,
    });
  }
});

// PATCH tambah jumlah pembaca saat artikel dibuka
router.patch('/:id/pembaca', async (req, res) => {
  try {
    await db.query(
      'UPDATE tips_artikel SET pembaca = COALESCE(pembaca, 0) + 1 WHERE id_artikel = ?',
      [req.params.id]
    );
    return res.json({ message: 'Jumlah pembaca diperbarui' });
  } catch (err) {
    return res.json({ message: 'Artikel dibuka', note: err.message });
  }
});

// POST tambah artikel baru (+ upload foto opsional)
router.post('/', uploadGambar, async (req, res) => {
  const uploadedPath = req.file ? `/uploads/artikel/${req.file.filename}` : null;

  try {
    const body = req.body || {};
    const judul = String(body.judul || '').trim();
    const kategori = String(body.kategori || '').trim();
    const ringkasan = String(body.ringkasan || '').trim();
    const isi_artikel = String(body.isi_artikel || '').trim();
    const penulis = String(body.penulis || 'Tim Karir Polibatam').trim();
    const waktu_baca = String(body.waktu_baca || '4 menit baca').trim();
    const tanggal_posting = normalizeDate(body.tanggal_posting);
    const status = normalizeStatus(body.status);

    const gambar = uploadedPath
      ? uploadedPath
      : body.gambar && String(body.gambar).trim()
      ? String(body.gambar).trim()
      : null;

    if (!judul || !kategori || !ringkasan || !stripHtml(isi_artikel) || !penulis) {
      if (uploadedPath) deleteLocalImage(uploadedPath);
      return res.status(400).json({
        message:
          'Field wajib belum lengkap! (Judul, kategori, ringkasan, isi artikel, dan penulis)',
      });
    }

    const [result] = await db.query(
      `INSERT INTO tips_artikel
        (judul, kategori, ringkasan, isi_artikel, gambar, penulis, waktu_baca, tanggal_posting, status, pembaca)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        judul,
        kategori,
        ringkasan,
        isi_artikel,
        gambar,
        penulis,
        waktu_baca,
        tanggal_posting,
        status,
      ]
    );

    const [rows] = await db.query(
      `SELECT ${SELECT_COLUMNS} FROM tips_artikel WHERE id_artikel = ? LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json({
      message: 'Artikel berhasil ditambahkan',
      id_artikel: result.insertId,
      data: rows[0],
    });
  } catch (err) {
    if (uploadedPath) deleteLocalImage(uploadedPath);
    console.error('Error POST /artikel:', err);
    return res.status(500).json({
      message: 'Gagal menambahkan artikel',
      error: err.message,
    });
  }
});

// PUT edit artikel (+ ganti atau hapus foto)
router.put('/:id', uploadGambar, async (req, res) => {
  const uploadedPath = req.file ? `/uploads/artikel/${req.file.filename}` : null;

  try {
    const [existing] = await db.query(
      'SELECT * FROM tips_artikel WHERE id_artikel = ? LIMIT 1',
      [req.params.id]
    );

    if (existing.length === 0) {
      if (uploadedPath) deleteLocalImage(uploadedPath);
      return res.status(404).json({ message: 'Artikel tidak ditemukan' });
    }

    const prev = existing[0];
    const body = req.body || {};

    const judul = body.judul !== undefined ? String(body.judul).trim() : prev.judul;
    const kategori = body.kategori !== undefined ? String(body.kategori).trim() : prev.kategori;
    const ringkasan = body.ringkasan !== undefined ? String(body.ringkasan).trim() : prev.ringkasan;
    const isi_artikel =
      body.isi_artikel !== undefined ? String(body.isi_artikel).trim() : prev.isi_artikel;
    const penulis = body.penulis !== undefined ? String(body.penulis).trim() : prev.penulis;
    const waktu_baca =
      body.waktu_baca !== undefined ? String(body.waktu_baca).trim() : prev.waktu_baca;
    const tanggal_posting =
      body.tanggal_posting !== undefined
        ? normalizeDate(body.tanggal_posting)
        : normalizeDate(prev.tanggal_posting);
    const status =
      body.status !== undefined ? normalizeStatus(body.status) : normalizeStatus(prev.status);

    let gambar = prev.gambar;
    let oldLocalToDelete = null;

    if (uploadedPath) {
      gambar = uploadedPath;
      oldLocalToDelete = prev.gambar;
    } else if (body.hapus_gambar === 'true' || body.hapus_gambar === true) {
      gambar = null;
      oldLocalToDelete = prev.gambar;
    } else if (body.gambar !== undefined) {
      const nextGambar = String(body.gambar || '').trim() || null;
      if (nextGambar !== prev.gambar) {
        oldLocalToDelete = prev.gambar;
      }
      gambar = nextGambar;
    }

    if (!judul || !kategori || !ringkasan || !stripHtml(isi_artikel) || !penulis) {
      if (uploadedPath) deleteLocalImage(uploadedPath);
      return res.status(400).json({
        message: 'Field wajib belum lengkap!',
      });
    }

    await db.query(
      `UPDATE tips_artikel SET
        judul = ?,
        kategori = ?,
        ringkasan = ?,
        isi_artikel = ?,
        gambar = ?,
        penulis = ?,
        waktu_baca = ?,
        tanggal_posting = ?,
        status = ?
       WHERE id_artikel = ?`,
      [
        judul,
        kategori,
        ringkasan,
        isi_artikel,
        gambar,
        penulis,
        waktu_baca,
        tanggal_posting,
        status,
        req.params.id,
      ]
    );

    if (oldLocalToDelete && oldLocalToDelete !== gambar) {
      deleteLocalImage(oldLocalToDelete);
    }

    const [rows] = await db.query(
      `SELECT ${SELECT_COLUMNS} FROM tips_artikel WHERE id_artikel = ? LIMIT 1`,
      [req.params.id]
    );

    return res.json({
      message: 'Artikel berhasil diperbarui',
      data: rows[0],
    });
  } catch (err) {
    if (uploadedPath) deleteLocalImage(uploadedPath);
    console.error('Error PUT /artikel/:id:', err);
    return res.status(500).json({
      message: 'Gagal memperbarui artikel',
      error: err.message,
    });
  }
});

// DELETE hanya foto sampul artikel
router.delete('/:id/gambar', async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT gambar FROM tips_artikel WHERE id_artikel = ? LIMIT 1',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Artikel tidak ditemukan' });
    }

    const oldGambar = existing[0].gambar;
    await db.query(
      'UPDATE tips_artikel SET gambar = NULL WHERE id_artikel = ?',
      [req.params.id]
    );

    deleteLocalImage(oldGambar);

    const [rows] = await db.query(
      `SELECT ${SELECT_COLUMNS} FROM tips_artikel WHERE id_artikel = ? LIMIT 1`,
      [req.params.id]
    );

    return res.json({
      message: 'Foto artikel berhasil dihapus',
      data: rows[0],
    });
  } catch (err) {
    console.error('Error DELETE /artikel/:id/gambar:', err);
    return res.status(500).json({
      message: 'Gagal menghapus foto artikel',
      error: err.message,
    });
  }
});

// DELETE hapus artikel (+ hapus file foto lokal jika ada)
router.delete('/:id', async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT gambar FROM tips_artikel WHERE id_artikel = ? LIMIT 1',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Artikel tidak ditemukan' });
    }

    await db.query(
      'DELETE FROM tips_artikel WHERE id_artikel = ?',
      [req.params.id]
    );

    deleteLocalImage(existing[0].gambar);

    return res.json({ message: 'Artikel berhasil dihapus' });
  } catch (err) {
    console.error('Error DELETE /artikel/:id:', err);
    return res.status(500).json({
      message: 'Gagal menghapus artikel',
      error: err.message,
    });
  }
});

module.exports = router;