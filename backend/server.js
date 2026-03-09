/* =====================================================
   server.js — Pusula Gayrimenkul Backend API
   ===================================================== */
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

/* ── MIDDLEWARE ── */
const ALLOWED_ORIGINS = [
    'http://localhost:3000',
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:5000',
];

app.use(cors({
    origin: function (origin, callback) {
        // Production: 8080 http-server + localhost geliştirme
        const allowed = [
            'http://localhost:3000',
            'http://localhost:5500',
            'http://127.0.0.1:5500',
            'http://127.0.0.1:8080',
            'http://localhost:8080',
            'http://localhost:5000',
        ];
        if (!origin || allowed.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('CORS: Bu kaynağa izin verilmiyor.'));
        }
    },
    credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ── STATIC FILES — Yüklenen Resimler ── */
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

/* ── ROUTES ── */
const listingRoutes = require('./routes/listingRoutes');
const messageRoutes = require('./routes/messageRoutes');
const authRoutes = require('./routes/authRoutes');

app.use('/api/listings', listingRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/auth', authRoutes);

/* ── HEALTH CHECK ── */
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
});

/* ── GİZLİ ADMIN GİRİŞ SAYFASI ── */
app.get(`/${process.env.ADMIN_SECRET_PATH || 'yonetici-giris-7226'}`, (req, res) => {
    res.sendFile(path.join(__dirname, '../admin_interface/login.html'));
});

/* ── 404 ── */
app.use((req, res) => {
    res.status(404).json({ error: 'Sayfa bulunamadı.' });
});

/* ── ERROR HANDLER ── */
app.use((err, req, res, next) => {
    // Hata detayı production'da loglanır ama kullanıcıya sızdırılmaz
    console.error('[ERROR]', err.message);
    res.status(err.status || 500).json({ error: 'Sunucu hatası.' });
});

app.listen(PORT, () => {
    console.log(`🚀 Sunucu: http://localhost:${PORT}`);
    console.log(`🔐 Admin giriş: http://localhost:${PORT}/${process.env.ADMIN_SECRET_PATH}`);
});
