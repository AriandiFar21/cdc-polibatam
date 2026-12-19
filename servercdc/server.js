const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const path = require('path'); // <-- Ditambahkan
require('dotenv').config();

const db = require('./config/db');
const lowonganRoutes = require('./routes/lowonganRoutes');
const agendaRoutes = require('./routes/agendaRoutes');
const artikelRoutes = require('./routes/artikelRoutes');
const magangRoutes = require('./routes/magangRoutes');
const faqRoutes = require('./routes/faqRoutes');
const rekapTracerRoutes = require('./routes/rekapTracerRoutes');
const beritaRoutes = require('./routes/beritaRoutes');

const app = express();
const PORT = process.env.PORT || 5050;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // <-- Ditambahkan

// Routing API
app.use('/api/lowongan', lowonganRoutes);
app.use('/api/agenda', agendaRoutes);
app.use('/api/artikel', artikelRoutes);
app.use(['/magang', '/api/magang'], magangRoutes);
app.use(['/faq', '/api/faq'], faqRoutes);
app.use('/api/rekap-tracer', rekapTracerRoutes);
app.use('/api/berita', beritaRoutes);

app.post('/login', async (req, res) => {
    const { username, password, rememberMe } = req.body;

    try {
        const [rows] = await db.query(
            'SELECT * FROM users WHERE username = ? LIMIT 1',
            [username]
        );

        if (rows.length === 0) {
            return res.status(401).json({ message: 'Username tidak ditemukan.' });
        }

        const user = rows[0];

        if (String(password) !== String(user.password)) {
            return res.status(401).json({ message: 'Password salah.' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username },
            process.env.JWT_SECRET || 'cdc_polibatam_jwt_secret_2026',
            { expiresIn: rememberMe ? '7d' : '1d' }
        );

        return res.json({ message: 'Login berhasil', token });
    } catch (err) {
        console.error('Login error:', err);
        return res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
    }
});

app.get('/', (req, res) => {
    res.send('API Backend Portal CDC Polibatam (MySQL) Berjalan!');
});

db.getConnection()
    .then((connection) => {
        console.log('Berhasil terhubung ke MySQL XAMPP (cdc_polibatam)');
        connection.release();
        app.listen(PORT, () => {
            console.log(`Server berjalan di http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Koneksi MySQL gagal:', err.message);
    });