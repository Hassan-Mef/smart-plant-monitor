
const express = require("express");
const cors = require("cors");
const db = require("./db");

const mqttClient = require("./mqttClient");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
    res.json({
        message: "Smart Plant Monitor API is running!",
        database: "PostgreSQL connected"
    });
});

// Receive readings (temporary HTTP endpoint)
app.post("/api/readings", async (req, res) => {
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

    try {
        const result = await db.query(
            `INSERT INTO sensor_readings
             (device_id, soil_moisture, temperature, humidity)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            ["device01", soilMoisture, temperature, humidity]
        );

        res.status(201).json({
            message: "Sensor data saved successfully",
            id: result.rows[0].id
        });
    } catch (error) {
        console.error("Insert error:", error.message);
        res.status(500).json({
            error: "Failed to save sensor readings"
        });
    }
});

// Get latest reading
app.get("/api/readings/latest", async (req, res) => {
    try {
        const result = await db.query(`
            SELECT
                id,
                soil_moisture AS "soilMoisture",
                temperature,
                humidity,
                created_at AS timestamp
            FROM sensor_readings
            ORDER BY id DESC
            LIMIT 1
        `);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "No sensor readings available"
            });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Latest reading error:", error.message);
        res.status(500).json({
            error: "Failed to retrieve latest reading"
        });
    }
});

// Get historical readings (latest 100)
app.get("/api/readings/history", async (req, res) => {
    try {
        const result = await db.query(`
            SELECT
                id,
                soil_moisture AS "soilMoisture",
                temperature,
                humidity,
                created_at AS timestamp
            FROM (
                SELECT *
                FROM sensor_readings
                ORDER BY id DESC
                LIMIT 100
            ) AS recent
            ORDER BY id ASC
        `);

        res.json(result.rows);
    } catch (error) {
        console.error("History error:", error.message);
        res.status(500).json({
            error: "Failed to retrieve reading history"
        });
    }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Plant API running on port ${PORT}`);
});
