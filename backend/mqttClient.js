
const mqtt = require("mqtt");
const db = require("./db");

const MQTT_BROKER = "mqtt://localhost:1883";
const MQTT_TOPIC = "smartplant/+/telemetry";

const client = mqtt.connect(MQTT_BROKER, {
    clientId: "smartplant_backend",
    reconnectPeriod: 5000,
    connectTimeout: 30000
});

client.on("connect", () => {
    console.log("Connected to EMQX broker!");

    client.subscribe(MQTT_TOPIC, (err) => {
        if (err) {
            console.error("MQTT subscription error:", err.message);
        } else {
            console.log("Subscribed to:", MQTT_TOPIC);
        }
    });
});

client.on("message", async (topic, message) => {
    try {
        const data = JSON.parse(message.toString());

        const { soilMoisture, temperature, humidity } = data;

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
            console.error("Invalid sensor data received");
            return;
        }

        const deviceId = topic.split("/")[1];

        const result = await db.query(
            `INSERT INTO sensor_readings
             (device_id, soil_moisture, temperature, humidity)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            [deviceId, soilMoisture, temperature, humidity]
        );

        console.log(
            `Reading saved! Device: ${deviceId}, ID: ${result.rows[0].id}`
        );

    } catch (error) {
        console.error("MQTT message processing error:", error.message);
    }
});

client.on("error", (err) => {
    console.error("MQTT error:", err.message);
});

module.exports = client;
