// 環境変数で指定した MySQL に接続する。API 間でコネクションプールを共有する。
const mysql = require('mysql2/promise');

const setuzokuPuru = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    charset: 'utf8mb4',
    connectionLimit: 5
});

module.exports = setuzokuPuru;
