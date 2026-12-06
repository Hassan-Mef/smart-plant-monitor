
#include <WiFi.h>
#include <HTTPClient.h>
#include <DHT.h>

// ==========================================
// Wi-Fi Configuration
// ==========================================

const char* WIFI_SSID = "Fantum_i7";
const char* WIFI_PASSWORD = "hassan123";

// Use your LAPTOP'S IP address, not ESP32's IP.
const char* SERVER_URL = "http://10.100.65.211:5000/api/readings";

// ==========================================
// Sensor Configuration
// ==========================================

// DHT11
#define DHT_PIN 25
#define DHT_TYPE DHT11

DHT dht(DHT_PIN, DHT_TYPE);

// Soil Moisture Sensor
#define SOIL_PIN 34

// Soil calibration values
// Adjust these based on your sensor's actual readings.
#define SOIL_DRY_RAW 3000
#define SOIL_WET_RAW 1500

// ==========================================
// Timing
// ==========================================

const unsigned long READ_INTERVAL = 5000;
unsigned long previousMillis = 0;

// ==========================================
// Wi-Fi Connection
// ==========================================

void connectWiFi() {

    Serial.println();
    Serial.print("Connecting to Wi-Fi: ");
    Serial.println(WIFI_SSID);

    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

    int attempts = 0;

    while (WiFi.status() != WL_CONNECTED && attempts < 30) {
        delay(500);
        Serial.print(".");
        attempts++;
    }

    if (WiFi.status() == WL_CONNECTED) {

        Serial.println();
        Serial.println("Wi-Fi connected!");

        Serial.print("ESP32 IP: ");
        Serial.println(WiFi.localIP());

    } else {

        Serial.println();
        Serial.println("Wi-Fi connection failed!");
    }
}

// ==========================================
// Read Soil Moisture
// ==========================================

int readSoilMoisture() {

    long total = 0;

    // Average multiple readings
    for (int i = 0; i < 10; i++) {
        total += analogRead(SOIL_PIN);
        delay(10);
    }

    int rawValue = total / 10;

    int moisture = map(
        rawValue,
        SOIL_DRY_RAW,
        SOIL_WET_RAW,
        0,
        100
    );

    moisture = constrain(moisture, 0, 100);

    Serial.print("Soil ADC: ");
    Serial.print(rawValue);

    Serial.print(" | Moisture: ");
    Serial.print(moisture);
    Serial.println("%");

    return moisture;
}

// ==========================================
// Read DHT11
// ==========================================

bool readDHT11(float &temperature, float &humidity) {

    humidity = dht.readHumidity();
    temperature = dht.readTemperature();

    if (isnan(humidity) || isnan(temperature)) {

        Serial.println("DHT11 reading failed!");
        return false;
    }

    Serial.print("Temperature: ");
    Serial.print(temperature);
    Serial.println(" C");

    Serial.print("Humidity: ");
    Serial.print(humidity);
    Serial.println(" %");

    return true;
}

// ==========================================
// Send Data to Backend
// ==========================================

void sendSensorData(
    int soilMoisture,
    float temperature,
    float humidity
) {

    if (WiFi.status() != WL_CONNECTED) {
        Serial.println("Wi-Fi disconnected. Cannot upload.");
        return;
    }

    HTTPClient http;

    http.begin(SERVER_URL);
    http.addHeader("Content-Type", "application/json");

    // Create JSON payload
    String jsonPayload = "{";

    jsonPayload += "\"soilMoisture\":" + String(soilMoisture) + ",";
    jsonPayload += "\"temperature\":" + String(temperature, 1) + ",";
    jsonPayload += "\"humidity\":" + String(humidity, 1);

    jsonPayload += "}";

    Serial.println();
    Serial.println("Sending data to backend:");
    Serial.println(jsonPayload);

    int httpResponseCode = http.POST(jsonPayload);

    if (httpResponseCode > 0) {

        Serial.print("HTTP Response Code: ");
        Serial.println(httpResponseCode);

        String response = http.getString();

        Serial.print("Server Response: ");
        Serial.println(response);

    } else {

        Serial.print("HTTP request failed: ");
        Serial.println(http.errorToString(httpResponseCode));
    }

    http.end();
}

// ==========================================
// Setup
// ==========================================

void setup() {

    Serial.begin(115200);

    delay(1000);

    Serial.println();
    Serial.println("================================");
    Serial.println(" Smart Plant Monitoring System");
    Serial.println("================================");

    // ADC configuration
    analogReadResolution(12);
    analogSetPinAttenuation(SOIL_PIN, ADC_11db);

    // Initialize DHT11
    dht.begin();

    Serial.println("DHT11 initialized.");

    // Connect Wi-Fi
    connectWiFi();

    Serial.println("System initialization complete.");
}

// ==========================================
// Main Loop
// ==========================================

void loop() {

    // Reconnect Wi-Fi if disconnected
    if (WiFi.status() != WL_CONNECTED) {

        Serial.println("Wi-Fi disconnected. Reconnecting...");
        connectWiFi();
    }

    unsigned long currentMillis = millis();

    if (currentMillis - previousMillis >= READ_INTERVAL) {

        previousMillis = currentMillis;

        Serial.println();
        Serial.println("========== SENSOR READINGS ==========");

        // Read soil moisture
        int soilMoisture = readSoilMoisture();

        // Read DHT11
        float temperature;
        float humidity;

        bool dhtValid = readDHT11(temperature, humidity);

        // Upload only when DHT11 readings are valid
        if (dhtValid) {

            sendSensorData(
                soilMoisture,
                temperature,
                humidity
            );

        } else {

            Serial.println("Skipping upload: invalid DHT11 data.");
        }

        Serial.println("=====================================");
    }
}
