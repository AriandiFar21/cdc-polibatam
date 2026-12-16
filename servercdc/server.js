const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const db = require('./config/db');
const lowonganRoutes = require('./routes/lowonganRoutes');
const agendaRoutes = require('./routes/agendaRoutes');
const artikelRoutes = require('./routes/artikelRoutes');

const app = express();
const PORT = process.env.PORT || 5050;

app.use(cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));
app.use(express.json());

// Routing API
app.use('/api/lowongan', lowonganRoutes);
app.use('/api/agenda', agendaRoutes);
app.use('/api/artikel', artikelRoutes);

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