
const Database = require("better-sqlite3");
const path = require("path");

// Create or open the database file
const dbPath = path.join(__dirname, "database", "plant_monitor.db");
const db = new Database(dbPath);

// Create sensor readings table
db.exec(`
    CREATE TABLE IF NOT EXISTS sensor_readings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        soil_moisture REAL NOT NULL,
        temperature REAL NOT NULL,
        humidity REAL NOT NULL,
        recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

console.log("SQLite database connected successfully!");

module.exports = db;
