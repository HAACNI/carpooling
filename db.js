const mysql = require('mysql2/promise');

// 1. Create a temporary connection to ensure the database exists
const initPool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'hack@123'
});

// 2. Set up the main database connection pool with the database selected
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'hack@123',
    database: 'carpool_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function initDB() {
    try {
        console.log('Connecting to MySQL...');
        // 1. Create database if it doesn't exist
        await initPool.query('CREATE DATABASE IF NOT EXISTS carpool_db');
        console.log('Database carpool_db ensured.');
        
        // Close the temporary pool
        await initPool.end();

        // 3. Create Users table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                full_name VARCHAR(100) NOT NULL,
                email VARCHAR(100) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                gender VARCHAR(20) DEFAULT 'unspecified',
                role VARCHAR(20) DEFAULT 'passenger',
                is_women_only_preference BOOLEAN DEFAULT FALSE,
                rating FLOAT DEFAULT 0,
                total_ratings INT DEFAULT 0,
                is_verified BOOLEAN DEFAULT TRUE
            )
        `);

        // 4. Create Rides table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS rides (
                id INT AUTO_INCREMENT PRIMARY KEY,
                driver_id INT NOT NULL,
                driver_name VARCHAR(100),
                source VARCHAR(100),
                destination VARCHAR(100),
                departure_time DATETIME,
                available_seats INT,
                original_seats INT,
                cost_per_seat FLOAT,
                is_women_only BOOLEAN DEFAULT FALSE,
                ride_type VARCHAR(50),
                description TEXT,
                status VARCHAR(20) DEFAULT 'Open',
                confirmed_seats INT DEFAULT 0,
                rating FLOAT DEFAULT 0,
                total_passengers INT DEFAULT 0,
                FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 5. Create Bookings table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS bookings (
                id INT AUTO_INCREMENT PRIMARY KEY,
                ride_id INT NOT NULL,
                passenger_id INT NOT NULL,
                seats INT NOT NULL,
                total_cost FLOAT,
                status VARCHAR(20) DEFAULT 'Confirmed',
                FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE,
                FOREIGN KEY (passenger_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 6. Create Messages table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS messages (
                id INT AUTO_INCREMENT PRIMARY KEY,
                ride_id INT NOT NULL,
                sender_id INT NOT NULL,
                sender_name VARCHAR(100),
                message TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE,
                FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        console.log('Database tables ensured successfully.');
    } catch (err) {
        console.error('Error initializing database:', err);
        process.exit(1);
    }
}

// We wrap the pool so it always uses 'carpool_db' after init
module.exports = {
    pool,
    initDB
};
