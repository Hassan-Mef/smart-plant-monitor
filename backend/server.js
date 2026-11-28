
const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Prepared SQL statements
const insertReading = db.prepare(`
    INSERT INTO sensor_readings
    (soil_moisture, temperature, humidity)
    VALUES (?, ?, ?)
`);

const getLatest = db.prepare(`
    SELECT
        id,
        soil_moisture AS soilMoisture,
        temperature,
        humidity,
        recorded_at AS timestamp
    FROM sensor_readings
    ORDER BY id DESC
    LIMIT 1
`);

const getHistory = db.prepare(`
    SELECT
        id,
        soil_moisture AS soilMoisture,
        temperature,
        humidity,
        recorded_at AS timestamp
    FROM (
        SELECT *
        FROM sensor_readings
        ORDER BY id DESC
        LIMIT 100
    )
    ORDER BY id ASC
`);

// Health check
app.get("/", (req, res) => {
    res.json({
        message: "Smart Plant Monitor API is running!",
        database: "SQLite connected"
    });
});

// Receive readings from ESP32
app.post("/api/readings", (req, res) => {
    const { soilMoisture, temperature, humidity } = req.body;

    if (
        typeof soilMoisture !== "number" ||
        typeof temperature !== "number" ||
        typeof humidity !== "number" ||
        !Number.isFinite(soilMoisture) ||
        !Number.isFinite(temperature) ||
        !Number.isFinite(humidity) ||
        soilMoisture < 0 || soilMoisture > 100 ||
        humidity < 0 || humidity > 100 ||
        temperature < -50 || temperature > 100
    ) {
        return res.status(400).json({
            error: "Invalid sensor readings"
        });
    }

    const result = insertReading.run(
        soilMoisture,
        temperature,
        humidity
    );

    res.status(201).json({
        message: "Sensor data saved successfully",
        id: result.lastInsertRowid
    });
});

// Get latest readings
app.get("/api/readings/latest", (req, res) => {
    const reading = getLatest.get();

    if (!reading) {
        return res.status(404).json({
            message: "No sensor readings available"
        });
    }

    res.json(reading);
});

// Get historical readings
app.get("/api/readings/history", (req, res) => {
    res.json(getHistory.all());
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Plant API running on port ${PORT}`);
});
