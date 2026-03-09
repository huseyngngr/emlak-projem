/* routes/messageRoutes.js — Mesaj API */
const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../db');
const auth = require('../middleware/auth');

// POST /api/messages — iletişim formu gönder (public)
router.post('/', async (req, res) => {
    try {
        const pool = await getPool();
        const { name, phone, email, subject, message } = req.body;

        if (!name || !phone || !message) {
            return res.status(400).json({ error: 'Ad, telefon ve mesaj zorunludur.' });
        }

        const result = await pool.request()
            .input('Name', sql.NVarChar(100), name)
            .input('Phone', sql.NVarChar(30), phone)
            .input('Email', sql.NVarChar(150), email || null)
            .input('Subject', sql.NVarChar(200), subject || null)
            .input('Message', sql.NVarChar(sql.MAX), message)
            .query(`
        INSERT INTO Messages (Name, Phone, Email, Subject, [Message])
        OUTPUT INSERTED.*
        VALUES (@Name, @Phone, @Email, @Subject, @Message)
      `);

        res.status(201).json({ success: true, data: result.recordset[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/messages — tüm mesajlar (auth gerekli)
router.get('/', auth, async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request()
            .query('SELECT * FROM Messages ORDER BY CreatedAt DESC');
        res.json({ success: true, count: result.recordset.length, data: result.recordset });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/messages/:id/read — okundu işaretle (auth gerekli)
router.patch('/:id/read', auth, async (req, res) => {
    try {
        const pool = await getPool();
        await pool.request()
            .input('id', sql.Int, parseInt(req.params.id))
            .query('UPDATE Messages SET IsRead = 1 WHERE Id = @id');
        res.json({ success: true, message: 'Mesaj okundu olarak işaretlendi.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/messages/:id (auth gerekli)
router.delete('/:id', auth, async (req, res) => {
    try {
        const pool = await getPool();
        await pool.request()
            .input('id', sql.Int, parseInt(req.params.id))
            .query('DELETE FROM Messages WHERE Id = @id');
        res.json({ success: true, message: 'Mesaj silindi.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
