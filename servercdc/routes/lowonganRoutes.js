const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. READ ALL - Ambil semua data lowongan (mendukung ?status=Aktif / Dibuka / Ditutup)
router.get('/', async (req, res) => {
    try {
        const { status } = req.query;
        let query = 'SELECT * FROM lowongan';
        const params = [];

        if (status && status !== 'Semua') {
            const statusMap = {
                Aktif: 'Dibuka',
                Tutup: 'Ditutup',
            };
            query += ' WHERE status_lowongan = ?';
            params.push(statusMap[status] || status);
        }

        query += ' ORDER BY id_lowongan DESC';

        const [rows] = await db.query(query, params);
        res.status(200).json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Gagal mengambil data lowongan', error: error.message });
    }
});

// 2. READ ONE - Ambil detail 1 lowongan berdasarkan ID
router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM lowongan WHERE id_lowongan = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Lowongan tidak ditemukan' });
        }
        res.status(200).json(rows[0]);
    } catch (error) {
        res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
    }
});

// 3. CREATE - Tambah lowongan baru
router.post('/', async (req, res) => {
    try {
        const {
            judul_lowongan,
            nama_perusahaan,
            logo_foto,
            kawasan_industri,
            sistem_kerja,
            deskripsi,
            status_lowongan,
            link_portal,
        } = req.body;

        if (!judul_lowongan || !nama_perusahaan || !kawasan_industri || !sistem_kerja || !deskripsi || !link_portal) {
            return res.status(400).json({ message: 'Field wajib belum lengkap!' });
        }

        const allowedStatus = ['Dibuka', 'Ditutup'];
        const finalStatus = status_lowongan || 'Dibuka';

        if (!allowedStatus.includes(finalStatus)) {
            return res.status(400).json({ message: 'Status lowongan harus Dibuka atau Ditutup' });
        }

        const sql = `
            INSERT INTO lowongan
            (judul_lowongan, nama_perusahaan, logo_foto, kawasan_industri, sistem_kerja, deskripsi, status_lowongan, link_portal)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            judul_lowongan,
            nama_perusahaan,
            logo_foto || '',
            kawasan_industri,
            sistem_kerja,
            deskripsi,
            finalStatus,
            link_portal,
        ];

        const [result] = await db.query(sql, values);

        res.status(201).json({
            message: 'Lowongan berhasil ditambahkan',
            data: { id_lowongan: result.insertId, ...req.body, status_lowongan: finalStatus },
        });
    } catch (error) {
        res.status(500).json({ message: 'Gagal menambah lowongan', error: error.message });
    }
});

// 4. UPDATE - Edit data lowongan atau ubah status Dibuka/Ditutup
router.put('/:id', async (req, res) => {
    try {
        const {
            judul_lowongan,
            nama_perusahaan,
            logo_foto,
            kawasan_industri,
            sistem_kerja,
            deskripsi,
            status_lowongan,
            link_portal,
        } = req.body;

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
            logo_foto || '',
            kawasan_industri,
            sistem_kerja,
            deskripsi,
            status_lowongan || 'Dibuka',
            link_portal,
            req.params.id,
        ];

        const [result] = await db.query(sql, values);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Lowongan tidak ditemukan' });
        }

        res.status(200).json({
            message: 'Lowongan berhasil diperbarui',
            data: { id_lowongan: Number(req.params.id), ...req.body },
        });
    } catch (error) {
        res.status(500).json({ message: 'Gagal memperbarui lowongan', error: error.message });
    }
});

// 5. DELETE - Hapus lowongan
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