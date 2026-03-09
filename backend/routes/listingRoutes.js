/* routes/listingRoutes.js — İlan CRUD API (PostgreSQL) */
const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const { getPool } = require('../db');
const auth = require('../middleware/auth');

const { v2: cloudinary } = require('cloudinary');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
require('dotenv').config();

/* ── CLOUDINARY AYARLARI ── */
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'pusula_emlak',
        allowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ width: 1200, crop: 'limit' }]
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }
});

// GET /api/listings — tüm ilanlar (filtreli)
router.get('/', async (req, res) => {
    try {
        const pool = await getPool();
        const { type, category, city, status, featured } = req.query;

        let query = 'SELECT * FROM Listings WHERE 1=1';
        const params = [];
        let paramIndex = 1;

        if (type) { query += ` AND "Type" = $${paramIndex++}`; params.push(type); }
        if (category) { query += ` AND Category = $${paramIndex++}`; params.push(category); }
        if (city) { query += ` AND City = $${paramIndex++}`; params.push(city); }
        if (status) { query += ` AND Status = $${paramIndex++}`; params.push(status); }
        if (featured) { query += ' AND IsFeatured = true'; }

        query += ' ORDER BY CreatedAt DESC';

        const result = await pool.query(query, params);

        res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (err) {
        console.error('GET /listings error:', err.message);
        res.status(500).json({ error: 'İlanlar alınamadı.' });
    }
});

// GET /api/listings/:id — tek ilan
router.get('/:id', async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.query('SELECT * FROM Listings WHERE Id = $1', [parseInt(req.params.id)]);

        if (!result.rows.length) {
            return res.status(404).json({ error: 'İlan bulunamadı.' });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (err) {
        console.error('GET /listings/:id error:', err.message);
        res.status(500).json({ error: 'İlan bilgisi alınamadı.' });
    }
});

// POST /api/listings — yeni ilan ekle (auth gerekli)
router.post('/', auth, upload.array('images', 20), async (req, res) => {
    try {
        const pool = await getPool();
        const { Title, Description, Price, PriceNote, Type, Category, City, District, M2, Rooms, Floor, Bathrooms, BuildingAge, Features, Status, IsFeatured } = req.body;

        if (!Title || !Type || !Category || !City) {
            return res.status(400).json({ error: 'Zorunlu alanlar eksik.' });
        }

        const parsedPrice = parseFloat(Price) || 0;
        if (parsedPrice === 0 && !PriceNote) {
            return res.status(400).json({ error: 'Fiyat veya Fiyat Tipi belirtilmelidir.' });
        }

        let uploadedImages = (req.files || []).map(f => f.path);

        if (req.body.coverImageIndex !== undefined) {
            const newIndex = parseInt(req.body.coverImageIndex, 10);
            if (!isNaN(newIndex) && newIndex >= 0 && newIndex < uploadedImages.length) {
                const coverUrl = uploadedImages[newIndex];
                uploadedImages.splice(newIndex, 1);
                uploadedImages.unshift(coverUrl);
            }
        }

        const imagesStr = uploadedImages.join(',');

        const result = await pool.query(`
            INSERT INTO Listings (Title, Description, Price, PriceNote, "Type", Category, City, District, M2, Rooms, Floor, Bathrooms, BuildingAge, Features, Images, Status, IsFeatured)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
            RETURNING *
        `, [
            Title, Description || '', parsedPrice, PriceNote || '', Type, Category, City, District || '',
            M2 ? parseInt(M2) : null, Rooms || '', Floor || '', Bathrooms || '', BuildingAge || '',
            Features || '', imagesStr, Status || 'active', IsFeatured ? true : false
        ]);

        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
        console.error('POST /listings error:', err.message);
        res.status(500).json({ error: 'İlan eklenemedi.' });
    }
});

// PUT /api/listings/:id — güncelle (auth gerekli)
router.put('/:id', auth, upload.array('images', 20), async (req, res) => {
    try {
        const pool = await getPool();
        const { Status, IsFeatured, Title, Price, PriceNote, Description, Type, Category, City, District, Rooms, Bathrooms, BuildingAge, M2 } = req.body;

        const newImages = (req.files || []).map(f => f.path);

        let keptImages = [];
        if (req.body.keepImages) {
            keptImages = Array.isArray(req.body.keepImages) ? req.body.keepImages : [req.body.keepImages];
        } else {
            const existing = await pool.query('SELECT Images FROM Listings WHERE Id = $1', [parseInt(req.params.id)]);
            const existingStr = existing.rows[0]?.images || '';
            keptImages = existingStr.split(',').map(s => s.trim()).filter(Boolean);
        }

        let finalImagesArr = [...keptImages, ...newImages].filter(Boolean);

        if (req.body.coverImageUrl) {
            const idx = finalImagesArr.indexOf(req.body.coverImageUrl);
            if (idx > 0) {
                finalImagesArr.splice(idx, 1);
                finalImagesArr.unshift(req.body.coverImageUrl);
            }
        } else if (req.body.coverImageIndex !== undefined) {
            const newIndex = parseInt(req.body.coverImageIndex, 10);
            if (!isNaN(newIndex) && newIndex >= 0 && newIndex < newImages.length) {
                const coverUrl = newImages[newIndex];
                const idx = finalImagesArr.indexOf(coverUrl);
                if (idx > 0) {
                    finalImagesArr.splice(idx, 1);
                    finalImagesArr.unshift(coverUrl);
                }
            }
        }

        const allImages = finalImagesArr.join(',');

        await pool.query(`
            UPDATE Listings SET 
                Status=$1, IsFeatured=$2, Title=$3, Price=$4, PriceNote=$5, Description=$6, 
                "Type"=$7, Category=$8, City=$9, District=$10, Rooms=$11, Bathrooms=$12, 
                BuildingAge=$13, M2=$14, Images=$15, UpdatedAt=CURRENT_TIMESTAMP
            WHERE Id=$16
        `, [
            Status || 'active', IsFeatured ? true : false, Title, parseFloat(Price) || 0, PriceNote || '', Description || '',
            Type || '', Category || '', City || '', District || '', Rooms || '', Bathrooms || '',
            BuildingAge || '', M2 ? parseInt(M2) : null, allImages, parseInt(req.params.id)
        ]);

        res.json({ success: true, message: 'İlan güncellendi.' });
    } catch (err) {
        console.error('PUT /listings/:id error:', err.message);
        res.status(500).json({ error: 'İlan güncellenemedi.' });
    }
});

// DELETE /api/listings/:id — sil (auth gerekli)
router.delete('/:id', auth, async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.query('DELETE FROM Listings WHERE Id = $1 RETURNING Id', [parseInt(req.params.id)]);

        if (!result.rows.length) {
            return res.status(404).json({ error: 'İlan bulunamadı.' });
        }
        res.json({ success: true, message: 'İlan silindi.', id: parseInt(req.params.id) });
    } catch (err) {
        console.error('DELETE /listings/:id error:', err.message);
        res.status(500).json({ error: 'İlan silinemedi.' });
    }
});

module.exports = router;
