/* routes/authRoutes.js — 2 Aşamalı Admin Girişi (PostgreSQL) */
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { getPool } = require('../db');
const auth = require('../middleware/auth');

/* ── OTP BELLEKTE SAKLAMA ── */
const otpStore = new Map();

/* ── BRUTE-FORCE KORUMASI ── */
const loginAttempts = new Map();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 5 * 60 * 1000;

function checkRateLimit(ip) {
    const now = Date.now();
    const data = loginAttempts.get(ip);
    if (data && now < data.resetAt) {
        if (data.count >= MAX_ATTEMPTS) return false;
        data.count++;
    } else {
        loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    }
    return true;
}

/* ── NODEMAILER TRANSPORT ── */
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
    },
});

/* ─────────────────────────────────────────────
   ADIM 1: Şifre Doğrula → OTP Üret & Gönder
───────────────────────────────────────────── */
router.post('/step1', async (req, res) => {
    const clientIp = req.ip || req.connection.remoteAddress;

    if (!checkRateLimit(clientIp)) {
        return res.status(429).json({ error: 'Çok fazla deneme. 5 dakika bekleyin.' });
    }

    try {
        const { password } = req.body;
        if (!password || typeof password !== 'string') {
            return res.status(400).json({ error: 'Şifre zorunludur.' });
        }

        const pool = await getPool();
        const result = await pool.query("SELECT Id, PasswordHash FROM Users WHERE Role = 'admin'");

        const dummyHash = '$2b$10$invalidhashfortimingprotection000000000000000000000000';
        const hash = result.rows[0]?.passwordhash || dummyHash;
        const isValid = await bcrypt.compare(password, hash);

        if (!result.rows.length || !isValid) {
            return res.status(401).json({ error: 'Şifre hatalı.' });
        }

        const user = result.rows[0];

        const otp = String(crypto.randomInt(100000, 999999));
        const expiresAt = Date.now() + 5 * 60 * 1000;
        otpStore.set(user.id, { otp, expiresAt, attempts: 0 });

        await transporter.sendMail({
            from: `"Pusula Gayrimenkul" <${process.env.MAIL_USER}>`,
            to: process.env.ADMIN_EMAIL,
            subject: 'Admin Giriş Doğrulama Kodu',
            html: `
                <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;border-radius:12px;border:1px solid #e2e8f0;">
                    <h2 style="color:#1a2a4a;margin-bottom:8px;">Pusula Gayrimenkul</h2>
                    <p style="color:#64748b;margin-bottom:24px;">Admin paneline giriş doğrulama kodunuz:</p>
                    <div style="background:#f8fafc;border:2px dashed #1a2a4a;border-radius:8px;padding:24px;text-align:center;margin-bottom:24px;">
                        <span style="font-size:36px;font-weight:700;letter-spacing:12px;color:#1a2a4a;">${otp}</span>
                    </div>
                    <p style="color:#94a3b8;font-size:13px;">Bu kod <strong>5 dakika</strong> geçerlidir.</p>
                </div>
            `,
        });

        res.json({ success: true, message: 'Doğrulama kodu e-postanıza gönderildi.' });
    } catch (_err) {
        console.error(_err);
        res.status(500).json({ error: 'Giriş işlemi başlatılamadı. Lütfen tekrar deneyin.' });
    }
});

/* ─────────────────────────────────────────────
   ADIM 2: OTP Doğrula → JWT Ver
───────────────────────────────────────────── */
router.post('/step2', async (req, res) => {
    try {
        const { otp } = req.body;
        if (!otp || typeof otp !== 'string') {
            return res.status(400).json({ error: 'Doğrulama kodu zorunludur.' });
        }

        const pool = await getPool();
        const result = await pool.query("SELECT Id, Name, Email, Role FROM Users WHERE Role = 'admin'");

        if (!result.rows.length) {
            return res.status(401).json({ error: 'Yetkisiz erişim.' });
        }

        const user = result.rows[0];
        const stored = otpStore.get(user.id);

        if (!stored) {
            return res.status(401).json({ error: 'Önce şifre doğrulaması yapın.' });
        }

        if (stored.attempts >= 5) {
            otpStore.delete(user.id);
            return res.status(429).json({ error: 'Çok fazla yanlış deneme. Tekrar giriş yapın.' });
        }

        if (Date.now() > stored.expiresAt) {
            otpStore.delete(user.id);
            return res.status(401).json({ error: 'Kod süresi doldu. Lütfen tekrar giriş yapın.' });
        }

        const otpBuffer = Buffer.from(stored.otp, 'utf8');
        const inputBuffer = Buffer.from(otp.trim().slice(0, 6), 'utf8');
        const match = otpBuffer.length === inputBuffer.length &&
            crypto.timingSafeEqual(otpBuffer, inputBuffer);

        if (!match) {
            stored.attempts++;
            return res.status(401).json({ error: 'Doğrulama kodu hatalı.' });
        }

        otpStore.delete(user.id);

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role, name: user.name },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
        );

        res.json({
            success: true,
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });
    } catch (_err) {
        res.status(500).json({ error: 'Doğrulama tamamlanamadı. Lütfen tekrar deneyin.' });
    }
});

/* ── GET /api/auth/me ── */
router.get('/me', auth, async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.query('SELECT Id, Name, Email, Phone, Role FROM Users WHERE Id = $1', [req.user.id]);

        if (!result.rows.length) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
        }
        const u = result.rows[0];
        res.json({ success: true, user: { id: u.id, name: u.name, email: u.email, phone: u.phone || '', role: u.role } });
    } catch (_err) {
        res.status(500).json({ error: 'Kullanıcı bilgisi alınamadı.' });
    }
});

/* ── POST /api/auth/logout ── */
router.post('/logout', auth, (req, res) => {
    res.json({ success: true, message: 'Çıkış yapıldı.' });
});

/* ── PUT /api/auth/profile ── */
router.put('/profile', auth, async (req, res) => {
    try {
        const { name, email, phone } = req.body;
        if (!name || !email) {
            return res.status(400).json({ error: 'Ad Soyad ve E-posta zorunludur.' });
        }

        const nameTrimmed = String(name).trim().slice(0, 100);
        const emailTrimmed = String(email).toLowerCase().trim().slice(0, 150);
        const phoneTrimmed = String(phone || '').trim().slice(0, 30);

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
            return res.status(400).json({ error: 'Geçerli bir e-posta adresi girin.' });
        }

        const pool = await getPool();
        const emailCheck = await pool.query(
            'SELECT Id FROM Users WHERE Email = $1 AND Id != $2',
            [emailTrimmed, req.user.id]
        );

        if (emailCheck.rows.length > 0) {
            return res.status(400).json({ error: 'Bu e-posta adresi zaten kullanılıyor.' });
        }

        await pool.query(
            'UPDATE Users SET Name = $1, Email = $2, Phone = $3 WHERE Id = $4',
            [nameTrimmed, emailTrimmed, phoneTrimmed, req.user.id]
        );

        res.json({ success: true, message: 'Profil güncellendi.', name: nameTrimmed, email: emailTrimmed, phone: phoneTrimmed });
    } catch (_err) {
        res.status(500).json({ error: 'Profil güncellenemedi.' });
    }
});

/* ── POST /api/auth/change-password ── */
router.post('/change-password', auth, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Mevcut ve yeni şifre zorunludur.' });
        }
        if (newPassword.length < 8) {
            return res.status(400).json({ error: 'Yeni şifre en az 8 karakter olmalıdır.' });
        }

        const pool = await getPool();
        const result = await pool.query('SELECT PasswordHash FROM Users WHERE Id = $1', [req.user.id]);

        if (!result.rows.length) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
        }

        const isValid = await bcrypt.compare(currentPassword, result.rows[0].passwordhash);
        if (!isValid) {
            return res.status(401).json({ error: 'Mevcut şifre hatalı.' });
        }

        const newHash = await bcrypt.hash(newPassword, 12);
        await pool.query('UPDATE Users SET PasswordHash = $1 WHERE Id = $2', [newHash, req.user.id]);

        res.json({ success: true, message: 'Şifre başarıyla güncellendi.' });
    } catch (_err) {
        res.status(500).json({ error: 'Şifre güncellenemedi.' });
    }
});

module.exports = router;
