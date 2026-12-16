const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET semua artikel (mendukung filter ?status=Published & ?kategori=...)
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM tips_artikel ORDER BY id_artikel DESC'
        );

        let result = rows;

        if (req.query.status) {
            const targetStatus = String(req.query.status).toLowerCase();
            result = result.filter(
                (item) => !item.status || String(item.status).toLowerCase() === targetStatus
            );
        }

        if (req.query.kategori && req.query.kategori !== 'Semua') {
            const targetKat = String(req.query.kategori).toLowerCase();
            result = result.filter(
                (item) => String(item.kategori || '').toLowerCase() === targetKat
            );
        }

        return res.json(result);
    } catch (err) {
        console.error('Error GET /api/artikel:', err);
        return res.status(500).json({ message: 'Gagal mengambil data artikel' });
    }
});

// GET detail artikel berdasarkan id_artikel
router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM tips_artikel WHERE id_artikel = ? LIMIT 1',
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Artikel tidak ditemukan' });
        }

        return res.json(rows[0]);
    } catch (err) {
        console.error('Error GET /api/artikel/:id:', err);
        return res.status(500).json({ message: 'Gagal mengambil detail artikel' });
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
        // Tetap return 200 jika kolom pembaca belum ditambahkan di tabel MySQL
        return res.json({ message: 'Artikel dibuka', note: err.message });
    }
});

// POST tambah artikel baru (untuk halaman Admin)
router.post('/', async (req, res) => {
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

    try {
        const [result] = await db.query(
            `INSERT INTO tips_artikel 
            (judul, kategori, ringkasan, isi_artikel, gambar, penulis, waktu_baca, tanggal_posting) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                judul,
                kategori,
                ringkasan,
                isi_artikel,
                gambar || 'default-artikel.jpg',
                penulis || 'Tim Karir Polibatam',
                waktu_baca || '4 menit baca',
                tanggal_posting || new Date().toISOString().split('T')[0],
            ]
        );

        return res.status(201).json({
            message: 'Artikel berhasil ditambahkan',
            id_artikel: result.insertId,
        });
    } catch (err) {
        console.error('Error POST /api/artikel:', err);
        return res.status(500).json({ message: 'Gagal menambahkan artikel' });
    }
});

// PUT edit artikel
router.put('/:id', async (req, res) => {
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

    try {
        await db.query(
            `UPDATE tips_artikel SET 
            judul = ?, kategori = ?, ringkasan = ?, isi_artikel = ?, 
            gambar = ?, penulis = ?, waktu_baca = ?, tanggal_posting = ?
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
                req.params.id,
            ]
        );

        return res.json({ message: 'Artikel berhasil diperbarui' });
    } catch (err) {
        console.error('Error PUT /api/artikel/:id:', err);
        return res.status(500).json({ message: 'Gagal memperbarui artikel' });
    }
});

// DELETE hapus artikel
router.delete('/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM tips_artikel WHERE id_artikel = ?', [req.params.id]);
        return res.json({ message: 'Artikel berhasil dihapus' });
    } catch (err) {
        console.error('Error DELETE /api/artikel/:id:', err);
        return res.status(500).json({ message: 'Gagal menghapus artikel' });
    }
});

module.exports = router;