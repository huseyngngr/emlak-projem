const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function initDB() {
    console.log('PostgreSQL Veritabanı Başlatılıyor...');

    // Config
    const client = new Client({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
    });

    try {
        await client.connect();
        console.log('✅ Render.com PostgreSQL bağlandı.');

        // Tabloları oku ve çalıştır
        console.log('Tablolar oluşturuluyor...');
        const sqlScript = fs.readFileSync(path.join(__dirname, 'sql', 'create_tables.sql'), 'utf8');
        await client.query(sqlScript);
        console.log('✅ Tablolar hazır.');

        // Varsayılan Admin Kullanıcısı Var Mı Kontrol Et
        const userCheck = await client.query("SELECT Id FROM Users WHERE Email = 'otokiralamapusula@gmail.com'");

        if (userCheck.rows.length === 0) {
            console.log('Varsayılan Admin oluşturuluyor...');
            const defaultPassword = 'admin'; // Şifreyi buradan istediğin bir şeyle değiştir
            const hash = await bcrypt.hash(defaultPassword, 12);

            await client.query(`
                INSERT INTO Users (Name, Email, PasswordHash, Phone, Role)
                VALUES ($1, $2, $3, $4, $5)
            `, ['Oto Kiralama Pusula', 'otokiralamapusula@gmail.com', hash, '05330000000', 'admin']);

            console.log('✅ Varsayılan Admin başarıyla eklendi! (E-posta: otokiralamapusula@gmail.com, Şifre: admin)');
        } else {
            console.log('⚡ Varsayılan Admin zaten mevcut, atlandı.');
        }

    } catch (err) {
        console.error('❌ HATA OLUŞTU:', err);
    } finally {
        await client.end();
        console.log('Veritabanı bağlantısı sonlandırıldı.');
    }
}

initDB();
