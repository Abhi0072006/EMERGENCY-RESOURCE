require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '1828',
  database: process.env.DB_NAME || 'emergencyresourceallocation',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

pool.getConnection()
  .then(conn => {
    console.log('Successfully connected to MySQL Database!');
    conn.release();
  })
  .catch(err => {
    console.error('Error connecting to MySQL:', err.message);
  });

module.exports = pool;
