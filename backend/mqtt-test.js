
const mqtt = require("mqtt");

const client = mqtt.connect("mqtt://localhost:1883");

const topic = "smartplant/device01/telemetry";

client.on("connect", () => {
    console.log("Connected to EMQX!");

    client.subscribe(topic, (err) => {
        if (err) {
            console.error("Subscription failed:", err.message);
            return;
        }

        console.log("Subscribed to:", topic);

        const testData = {
            soilMoisture: 65,
            temperature: 29.5,
            humidity: 58
        };

        client.publish(topic, JSON.stringify(testData), (err) => {
            if (err) {
                console.error("Publish failed:", err.message);
            } else {
                console.log("Test message published!");
            }
        });
    });
});

client.on("message", (receivedTopic, message) => {
    console.log("Message received!");
    console.log("Topic:", receivedTopic);
    console.log("Payload:", message.toString());

    client.end();
});

client.on("error", (err) => {
    console.error("MQTT error:", err.message);
});

