const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const db = require('./config/db');
const verifyToken = require('./middleware/verifyToken');
const lowonganRoutes = require('./routes/lowonganRoutes');
const magangRoutes = require('./routes/magangRoutes');
const artikelRoutes = require('./routes/artikelRoutes');
const faqRoutes = require('./routes/faqRoutes');

const app = express();
const PORT = process.env.PORT || 5050;
const JWT_SECRET = process.env.JWT_SECRET || 'cdc_polibatam_jwt_secret_2026';

app.use(cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// Endpoint Login Admin (Menerbitkan Token JWT)
app.post('/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: 'Username dan password wajib diisi.'
        });
    }

    try {
        const [results] = await db.query(
            'SELECT * FROM users WHERE username = ? AND password = ?',
            [username, password]
        );

        if (results.length > 0) {
            const user = results[0];
            const token = jwt.sign(
                { id: user.id, username: user.username },
                JWT_SECRET,
                { expiresIn: '1h' }
            );
            return res.status(200).json({ success: true, token });
        } else {
            return res.status(401).json({
                success: false,
                message: 'Username atau password salah.'
            });
        }
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server.',
            error: err.message
        });
    }
});

// Middleware proteksi: GET tetap terbuka untuk portal publik,
// sedangkan POST, PUT, PATCH, DELETE wajib menyertakan Bearer Token
const protectWriteOperations = (req, res, next) => {
    if (req.method === 'GET') {
        return next();
    }
    return verifyToken(req, res, next);
};

// Routes Data
app.use('/lowongan', protectWriteOperations, lowonganRoutes);
app.use('/magang', protectWriteOperations, magangRoutes);
app.use('/artikel', protectWriteOperations, artikelRoutes);
app.use('/faq', protectWriteOperations, faqRoutes);

app.get('/', (req, res) => {
    res.send('Backend Portal CDC Polibatam (MySQL + JWT) Berjalan!');
});

db.getConnection()
    .then((connection) => {
        console.log('Berhasil terhubung ke MySQL XAMPP (db_cdc_polibatam)');
        connection.release();
        app.listen(PORT, () => {
            console.log(`Server berjalan di http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Koneksi MySQL gagal. Pastikan XAMPP MySQL sudah aktif:', err.message);
    });