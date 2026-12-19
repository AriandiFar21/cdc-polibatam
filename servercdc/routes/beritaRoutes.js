const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db');

const SELECT_COLUMNS = `
  b.id_berita,
  b.id_agenda,
  b.judul,
  b.kategori,
  b.ringkasan,
  b.isi_berita,
  b.gambar,
  b.lokasi_kegiatan,
  b.tanggal_kegiatan,
  b.jumlah_peserta,
  b.penulis,
  DATE_FORMAT(b.tanggal_publikasi, '%Y-%m-%d') AS tanggal_publikasi,
  b.status,
  b.pembaca,
  b.created_at,
  b.updated_at,
  a.judul AS judul_agenda_asal,
  a.status AS status_agenda_asal,
  a.tanggal AS tanggal_agenda_asal,
  a.lokasi AS lokasi_agenda_asal,
  a.gambar AS gambar_agenda_asal
`;

const VALID_STATUS = ['Published', 'Draft'];
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

// Folder penyimpanan foto dokumentasi berita
const UPLOAD_DIR = path.join(__dirname, '../uploads/berita');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXT.includes(ext) ? ext : '.jpg';
    cb(null, `berita-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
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
  if (!gambarPath.startsWith('/uploads/berita/')) return;
  const filename = path.basename(gambarPath);
  const fullPath = path.resolve(UPLOAD_DIR, filename);
  if (!fullPath.startsWith(path.resolve(UPLOAD_DIR) + path.sep)) return;
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (err) {
      console.warn('Gagal menghapus foto berita lama:', err.message);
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

const parseOptionalPositiveInt = (val) => {
  if (val === undefined || val === null || String(val).trim() === '') return null;
  const num = Number(val);
  return Number.isInteger(num) && num > 0 ? num : NaN;
};

const parseOptionalNonNegInt = (val) => {
  if (val === undefined || val === null || String(val).trim() === '') return null;
  const num = Number(val);
  return Number.isInteger(num) && num >= 0 ? num : NaN;
};

const validateCompletedAgenda = async (idAgenda) => {
  const [rows] = await db.query(
    'SELECT id, judul, kategori, tanggal, lokasi, gambar, status FROM agenda WHERE id = ? LIMIT 1',
    [idAgenda]
  );

  if (rows.length === 0) {
    return { error: 'Agenda karier yang dipilih tidak ditemukan.', statusCode: 404 };
  }

  const agenda = rows[0];
  if (String(agenda.status || '').trim().toLowerCase() !== 'selesai') {
    return {
      error: `Agenda "${agenda.judul}" masih berstatus "${agenda.status}". Hanya agenda berstatus "Selesai" yang dapat diturunkan menjadi Berita Terbaru.`,
      statusCode: 400,
    };
  }

  return { agenda };
};

// GET daftar agenda karier yang sudah Selesai beserta gambar & jumlah berita turunannya
// (Wajib diletakkan SEBELUM route GET /:id)
router.get('/agenda-selesai', async (_req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        a.id,
        a.judul,
        a.kategori,
        a.tanggal,
        a.lokasi,
        a.gambar,
        a.status,
        COUNT(b.id_berita) AS jumlah_berita,
        MAX(b.id_berita) AS id_berita_terkait
      FROM agenda a
      LEFT JOIN berita_terbaru b ON b.id_agenda = a.id
      WHERE LOWER(TRIM(a.status)) = 'selesai'
      GROUP BY a.id, a.judul, a.kategori, a.tanggal, a.lokasi, a.gambar, a.status
      ORDER BY a.id DESC
    `);
    return res.json(rows);
  } catch (err) {
    console.error('Error GET /berita/agenda-selesai:', err);
    return res.status(500).json({
      message: 'Gagal mengambil daftar agenda selesai',
      error: err.message,
    });
  }
});

// GET semua berita (mendukung ?status=Published, ?kategori=..., ?limit=...)
router.get('/', async (req, res) => {
  try {
    const { status, kategori, limit } = req.query;
    let query = `
      SELECT ${SELECT_COLUMNS}
      FROM berita_terbaru b
      LEFT JOIN agenda a ON a.id = b.id_agenda
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'Semua') {
      query += ' AND LOWER(b.status) = LOWER(?)';
      params.push(String(status).trim());
    }

    if (kategori && kategori !== 'Semua') {
      query += ' AND LOWER(b.kategori) = LOWER(?)';
      params.push(String(kategori).trim());
    }

    query += ' ORDER BY b.tanggal_publikasi DESC, b.id_berita DESC';

    const numericLimit = Number(limit);
    if (Number.isInteger(numericLimit) && numericLimit > 0) {
      query += ' LIMIT ?';
      params.push(numericLimit);
    }

    const [rows] = await db.query(query, params);
    return res.json(rows);
  } catch (err) {
    console.error('Error GET /berita:', err);
    return res.status(500).json({
      message: 'Gagal mengambil data berita terbaru',
      error: err.message,
    });
  }
});

// GET detail satu berita
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ${SELECT_COLUMNS}
       FROM berita_terbaru b
       LEFT JOIN agenda a ON a.id = b.id_agenda
       WHERE b.id_berita = ? LIMIT 1`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Berita tidak ditemukan' });
    }

    return res.json(rows[0]);
  } catch (err) {
    console.error('Error GET /berita/:id:', err);
    return res.status(500).json({
      message: 'Gagal mengambil detail berita',
      error: err.message,
    });
  }
});

// PATCH tambah jumlah pembaca saat berita dibuka di portal publik
router.patch('/:id/pembaca', async (req, res) => {
  try {
    await db.query(
      'UPDATE berita_terbaru SET pembaca = COALESCE(pembaca, 0) + 1 WHERE id_berita = ?',
      [req.params.id]
    );
    return res.json({ message: 'Jumlah pembaca diperbarui' });
  } catch (err) {
    return res.json({ message: 'Berita dibuka', note: err.message });
  }
});

// POST tambah berita baru (turunan agenda selesai atau berita dokumentasi umum)
router.post('/', uploadGambar, async (req, res) => {
  const uploadedPath = req.file ? `/uploads/berita/${req.file.filename}` : null;

  try {
    const body = req.body || {};
    const id_agenda = parseOptionalPositiveInt(body.id_agenda);
    const jumlah_peserta = parseOptionalNonNegInt(body.jumlah_peserta);

    if (Number.isNaN(id_agenda)) {
      if (uploadedPath) deleteLocalImage(uploadedPath);
      return res.status(400).json({ message: 'ID agenda tidak valid.' });
    }
    if (Number.isNaN(jumlah_peserta)) {
      if (uploadedPath) deleteLocalImage(uploadedPath);
      return res.status(400).json({ message: 'Jumlah peserta harus berupa angka bulat >= 0.' });
    }

    let linkedAgenda = null;
    if (id_agenda !== null) {
      const check = await validateCompletedAgenda(id_agenda);
      if (check.error) {
        if (uploadedPath) deleteLocalImage(uploadedPath);
        return res.status(check.statusCode).json({ message: check.error });
      }
      linkedAgenda = check.agenda;
    }

    const judul = String(
      body.judul || (linkedAgenda ? `Liputan: ${linkedAgenda.judul}` : '')
    ).trim();
    const kategori = String(body.kategori || linkedAgenda?.kategori || 'Agenda Karier').trim();
    const ringkasan = String(body.ringkasan || '').trim();
    const isi_berita = String(body.isi_berita || '').trim();
    const lokasi_kegiatan =
      String(body.lokasi_kegiatan || linkedAgenda?.lokasi || '').trim() || null;
    const tanggal_kegiatan =
      String(body.tanggal_kegiatan || linkedAgenda?.tanggal || '').trim() || null;
    const penulis = String(body.penulis || 'Humas CDC Polibatam').trim();
    const tanggal_publikasi = normalizeDate(body.tanggal_publikasi);
    const status = normalizeStatus(body.status);

    const skipAgendaGambar = body.hapus_gambar === 'true' || body.hapus_gambar === true;
    const rawGambar =
      body.gambar && String(body.gambar).trim() ? String(body.gambar).trim() : '';
    const fallbackAgendaGambar = String(linkedAgenda?.gambar || '').trim() || null;

    const gambar = uploadedPath
      ? uploadedPath
      : skipAgendaGambar
      ? null
      : rawGambar || fallbackAgendaGambar;

    if (!judul || !kategori || !ringkasan || !isi_berita || !penulis) {
      if (uploadedPath) deleteLocalImage(uploadedPath);
      return res.status(400).json({
        message:
          'Field wajib belum lengkap! (Judul, kategori, ringkasan, isi berita, dan penulis)',
      });
    }

    const [result] = await db.query(
      `INSERT INTO berita_terbaru
        (id_agenda, judul, kategori, ringkasan, isi_berita, gambar, lokasi_kegiatan, tanggal_kegiatan, jumlah_peserta, penulis, tanggal_publikasi, status, pembaca)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        id_agenda,
        judul,
        kategori,
        ringkasan,
        isi_berita,
        gambar,
        lokasi_kegiatan,
        tanggal_kegiatan,
        jumlah_peserta,
        penulis,
        tanggal_publikasi,
        status,
      ]
    );

    const [rows] = await db.query(
      `SELECT ${SELECT_COLUMNS}
       FROM berita_terbaru b
       LEFT JOIN agenda a ON a.id = b.id_agenda
       WHERE b.id_berita = ? LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json({
      message: 'Berita terbaru berhasil ditambahkan',
      id_berita: result.insertId,
      data: rows[0],
    });
  } catch (err) {
    if (uploadedPath) deleteLocalImage(uploadedPath);
    console.error('Error POST /berita:', err);
    return res.status(500).json({
      message: 'Gagal menambahkan berita terbaru',
      error: err.message,
    });
  }
});

// PUT edit berita terbaru (+ ganti atau hapus foto)
router.put('/:id', uploadGambar, async (req, res) => {
  const uploadedPath = req.file ? `/uploads/berita/${req.file.filename}` : null;

  try {
    const [existing] = await db.query(
      'SELECT * FROM berita_terbaru WHERE id_berita = ? LIMIT 1',
      [req.params.id]
    );

    if (existing.length === 0) {
      if (uploadedPath) deleteLocalImage(uploadedPath);
      return res.status(404).json({ message: 'Berita tidak ditemukan' });
    }

    const prev = existing[0];
    const body = req.body || {};

    let id_agenda = prev.id_agenda;
    if (body.id_agenda !== undefined) {
      id_agenda = parseOptionalPositiveInt(body.id_agenda);
      if (Number.isNaN(id_agenda)) {
        if (uploadedPath) deleteLocalImage(uploadedPath);
        return res.status(400).json({ message: 'ID agenda tidak valid.' });
      }
      if (id_agenda !== null && id_agenda !== prev.id_agenda) {
        const check = await validateCompletedAgenda(id_agenda);
        if (check.error) {
          if (uploadedPath) deleteLocalImage(uploadedPath);
          return res.status(check.statusCode).json({ message: check.error });
        }
      }
    }

    let jumlah_peserta = prev.jumlah_peserta;
    if (body.jumlah_peserta !== undefined) {
      jumlah_peserta = parseOptionalNonNegInt(body.jumlah_peserta);
      if (Number.isNaN(jumlah_peserta)) {
        if (uploadedPath) deleteLocalImage(uploadedPath);
        return res.status(400).json({ message: 'Jumlah peserta harus berupa angka bulat >= 0.' });
      }
    }

    const judul = body.judul !== undefined ? String(body.judul).trim() : prev.judul;
    const kategori = body.kategori !== undefined ? String(body.kategori).trim() : prev.kategori;
    const ringkasan = body.ringkasan !== undefined ? String(body.ringkasan).trim() : prev.ringkasan;
    const isi_berita = body.isi_berita !== undefined ? String(body.isi_berita).trim() : prev.isi_berita;
    const lokasi_kegiatan =
      body.lokasi_kegiatan !== undefined
        ? String(body.lokasi_kegiatan || '').trim() || null
        : prev.lokasi_kegiatan;
    const tanggal_kegiatan =
      body.tanggal_kegiatan !== undefined
        ? String(body.tanggal_kegiatan || '').trim() || null
        : prev.tanggal_kegiatan;
    const penulis = body.penulis !== undefined ? String(body.penulis).trim() : prev.penulis;
    const tanggal_publikasi =
      body.tanggal_publikasi !== undefined
        ? normalizeDate(body.tanggal_publikasi)
        : normalizeDate(prev.tanggal_publikasi);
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

    if (!judul || !kategori || !ringkasan || !isi_berita || !penulis) {
      if (uploadedPath) deleteLocalImage(uploadedPath);
      return res.status(400).json({ message: 'Field wajib belum lengkap!' });
    }

    await db.query(
      `UPDATE berita_terbaru SET
        id_agenda = ?,
        judul = ?,
        kategori = ?,
        ringkasan = ?,
        isi_berita = ?,
        gambar = ?,
        lokasi_kegiatan = ?,
        tanggal_kegiatan = ?,
        jumlah_peserta = ?,
        penulis = ?,
        tanggal_publikasi = ?,
        status = ?
       WHERE id_berita = ?`,
      [
        id_agenda,
        judul,
        kategori,
        ringkasan,
        isi_berita,
        gambar,
        lokasi_kegiatan,
        tanggal_kegiatan,
        jumlah_peserta,
        penulis,
        tanggal_publikasi,
        status,
        req.params.id,
      ]
    );

    if (oldLocalToDelete && oldLocalToDelete !== gambar) {
      deleteLocalImage(oldLocalToDelete);
    }

    const [rows] = await db.query(
      `SELECT ${SELECT_COLUMNS}
       FROM berita_terbaru b
       LEFT JOIN agenda a ON a.id = b.id_agenda
       WHERE b.id_berita = ? LIMIT 1`,
      [req.params.id]
    );

    return res.json({
      message: 'Berita terbaru berhasil diperbarui',
      data: rows[0],
    });
  } catch (err) {
    if (uploadedPath) deleteLocalImage(uploadedPath);
    console.error('Error PUT /berita/:id:', err);
    return res.status(500).json({
      message: 'Gagal memperbarui berita terbaru',
      error: err.message,
    });
  }
});

// DELETE hanya foto dokumentasi berita
router.delete('/:id/gambar', async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT gambar FROM berita_terbaru WHERE id_berita = ? LIMIT 1',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Berita tidak ditemukan' });
    }

    const oldGambar = existing[0].gambar;
    await db.query(
      'UPDATE berita_terbaru SET gambar = NULL WHERE id_berita = ?',
      [req.params.id]
    );

    deleteLocalImage(oldGambar);

    const [rows] = await db.query(
      `SELECT ${SELECT_COLUMNS}
       FROM berita_terbaru b
       LEFT JOIN agenda a ON a.id = b.id_agenda
       WHERE b.id_berita = ? LIMIT 1`,
      [req.params.id]
    );

    return res.json({
      message: 'Foto berita berhasil dihapus',
      data: rows[0],
    });
  } catch (err) {
    console.error('Error DELETE /berita/:id/gambar:', err);
    return res.status(500).json({
      message: 'Gagal menghapus foto berita',
      error: err.message,
    });
  }
});

// DELETE hapus berita (+ hapus file foto lokal jika ada)
router.delete('/:id', async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT gambar FROM berita_terbaru WHERE id_berita = ? LIMIT 1',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Berita tidak ditemukan' });
    }

    await db.query('DELETE FROM berita_terbaru WHERE id_berita = ?', [req.params.id]);
    deleteLocalImage(existing[0].gambar);

    return res.json({ message: 'Berita berhasil dihapus' });
  } catch (err) {
    console.error('Error DELETE /berita/:id:', err);
    return res.status(500).json({
      message: 'Gagal menghapus berita',
      error: err.message,
    });
  }
});

module.exports = router;