const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. READ ALL - Ambil semua data agenda (mendukung filter ?kategori=... & ?status=...)
router.get('/', async (req, res) => {
    try {
        const { kategori, status } = req.query;
        let query = 'SELECT * FROM agenda WHERE 1=1';
        const params = [];

        if (kategori && kategori !== 'Semua') {
            query += ' AND kategori = ?';
            params.push(kategori);
        }

        if (status && status !== 'Semua') {
            query += ' AND status = ?';
            params.push(status);
        }

        query += ' ORDER BY isFeatured DESC, created_at DESC';

        const [rows] = await db.query(query, params);
        res.status(200).json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Gagal mengambil data agenda', error: error.message });
    }
});

// 2. READ ONE - Ambil detail 1 agenda berdasarkan ID
router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM agenda WHERE id = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Agenda tidak ditemukan' });
        }
        res.status(200).json(rows[0]);
    } catch (error) {
        res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
    }
});

// 3. CREATE - Tambah agenda baru
router.post('/', async (req, res) => {
    try {
        const {
            judul, kategori, tanggal, waktu, lokasi, penyelenggara,
            gambar, ringkasan, deskripsi, tags, linkPendaftaran, isFeatured, status
        } = req.body;

        if (!judul || !tanggal || !lokasi || !ringkasan || !deskripsi) {
            return res.status(400).json({ message: 'Judul, tanggal, lokasi, ringkasan, dan deskripsi wajib diisi!' });
        }

        const sql = `
            INSERT INTO agenda 
            (judul, kategori, tanggal, waktu, lokasi, penyelenggara, gambar, ringkasan, deskripsi, tags, linkPendaftaran, isFeatured, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            judul,
            kategori || 'Workshop & Pelatihan',
            tanggal,
            waktu || '08.00 - 16.00 WIB',
            lokasi,
            penyelenggara || 'CDC Politeknik Negeri Batam',
            gambar || 'https://images.unsplash.com/photo-1540317580384-e5d43616b9aa?q=80&w=2070&auto=format&fit=crop',
            ringkasan,
            deskripsi,
            tags || '',
            linkPendaftaran || '',
            isFeatured ? 1 : 0,
            status || 'Akan Datang',
        ];

        const [result] = await db.query(sql, values);
        res.status(201).json({
            message: 'Agenda berhasil ditambahkan',
            data: { id: result.insertId, ...req.body },
        });
    } catch (error) {
        res.status(500).json({ message: 'Gagal menambah agenda', error: error.message });
    }
});

// 4. UPDATE - Edit data agenda
router.put('/:id', async (req, res) => {
    try {
        const {
            judul, kategori, tanggal, waktu, lokasi, penyelenggara,
            gambar, ringkasan, deskripsi, tags, linkPendaftaran, isFeatured, status
        } = req.body;

        const sql = `
            UPDATE agenda SET
                judul = ?, kategori = ?, tanggal = ?, waktu = ?, lokasi = ?,
                penyelenggara = ?, gambar = ?, ringkasan = ?, deskripsi = ?,
                tags = ?, linkPendaftaran = ?, isFeatured = ?, status = ?
            WHERE id = ?
        `;

        const values = [
            judul, kategori, tanggal, waktu, lokasi, penyelenggara,
            gambar, ringkasan, deskripsi, tags, linkPendaftaran,
            isFeatured ? 1 : 0, status, req.params.id
        ];

        const [result] = await db.query(sql, values);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Agenda tidak ditemukan' });
        }

        res.status(200).json({ message: 'Agenda berhasil diperbarui' });
    } catch (error) {
        res.status(500).json({ message: 'Gagal memperbarui agenda', error: error.message });
    }
});

// 5. DELETE - Hapus agenda
router.delete('/:id', async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM agenda WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Agenda tidak ditemukan' });
        }
        res.status(200).json({ message: 'Agenda berhasil dihapus' });
    } catch (error) {
        res.status(500).json({ message: 'Gagal menghapus agenda', error: error.message });
    }
});

module.exports = router;