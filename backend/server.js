
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Temporary sensor data (demo values)
let sensorData = {
    soilMoisture: 65,
    temperature: 28,
    humidity: 55,
    timestamp: new Date()
};

// Store recent readings in memory
let history = [sensorData];

// Health check
app.get("/", (req, res) => {
    res.json({
        message: "Smart Plant Monitor API is running!"
    });
});

// Receive sensor readings from ESP32
app.post("/api/readings", (req, res) => {
    const { soilMoisture, temperature, humidity } = req.body;

    if (
        typeof soilMoisture !== "number" ||
        typeof temperature !== "number" ||
        typeof humidity !== "number"
    ) {
        return res.status(400).json({
            error: "Invalid sensor data"
        });
    }

    sensorData = {
        soilMoisture,
        temperature,
        humidity,
        timestamp: new Date()
    };

    history.push(sensorData);

    // Keep only the latest 100 readings
    if (history.length > 100) {
        history.shift();
    }

    res.status(201).json({
        message: "Sensor data received successfully",
        data: sensorData
    });
});

// Get latest sensor readings
app.get("/api/readings/latest", (req, res) => {
    res.json(sensorData);
});

// Get historical readings
app.get("/api/readings/history", (req, res) => {
    res.json(history);
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Plant API running on port ${PORT}`);
});
