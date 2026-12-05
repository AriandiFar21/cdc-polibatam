const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/db');
const lowonganRoutes = require('./routes/lowonganRoutes');
const magangRoutes = require('./routes/magangRoutes');
const artikelRoutes = require('./routes/artikelRoutes');
const faqRoutes = require('./routes/faqRoutes');

const app = express();
const PORT = process.env.PORT || 5050;

app.use(cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));
app.use(express.json());

// Routes API
app.use('/api/lowongan', lowonganRoutes);
app.use('/api/magang', magangRoutes);
app.use('/api/artikel', artikelRoutes);
app.use('/api/faq', faqRoutes);

app.get('/', (req, res) => {
    res.send('API Backend Portal CDC Polibatam (MySQL) Berjalan!');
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