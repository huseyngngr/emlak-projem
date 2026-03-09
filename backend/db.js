/* db.js — PostgreSQL (Render.com) bağlantı havuzu */
const { Pool } = require('pg');
require('dotenv').config();

const config = {
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false // Render.com ve çoğu cloud provider için gereklidir
    },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
};

let poolPromise;

function getPool() {
    if (!poolPromise) {
        const pool = new Pool(config);

        poolPromise = pool.connect()
            .then(client => {
                console.log('✅ PostgreSQL (Render) bağlantısı kuruldu');
                client.release();
                return pool;
            })
            .catch(err => {
                console.error('❌ PostgreSQL bağlantı hatası:', err.message);
                poolPromise = null;
                throw err;
            });
    }
    return poolPromise;
}

module.exports = { getPool };
