#include <stdio.h>
#include <string.h>
#include <stdbool.h>
#include <stdint.h>

#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/event_groups.h"

#include "esp_log.h"
#include "esp_err.h"
#include "esp_event.h"
#include "esp_netif.h"
#include "esp_wifi.h"
#include "esp_http_client.h"
#include "esp_timer.h"
#include "esp_rom_sys.h"
#include "nvs_flash.h"

#include "driver/gpio.h"
#include "esp_adc/adc_oneshot.h"

/* ------------ USER CONFIGURATION ------------ */

// Wi-Fi credentials
#define WIFI_SSID       "Fantum_i7"
#define WIFI_PASSWORD   "hassan123"

// Laptop IP address, not localhost
#define API_URL "http://10.100.65.211:5000/api/readings"

// Sensor pins
#define SOIL_ADC_CHANNEL ADC_CHANNEL_6  // GPIO34
#define DHT_PIN          GPIO_NUM_27

// Initial calibration values: adjust after testing
#define SOIL_DRY_RAW 3000
#define SOIL_WET_RAW 1500

// temporary values for DHT11 sesnor 

#define DEMO_TEMPERATURE  25
#define DEMO_HUMIDITY     55

#define WIFI_CONNECTED_BIT BIT0

static const char *TAG = "PLANT_MONITOR";

static EventGroupHandle_t wifi_event_group;
static adc_oneshot_unit_handle_t adc_handle;


/* ------------ WIFI ------------ */

static void wifi_event_handler(
    void *arg,
    esp_event_base_t event_base,
    int32_t event_id,
    void *event_data)
{
    if (event_base == WIFI_EVENT &&
        event_id == WIFI_EVENT_STA_START) {

        esp_wifi_connect();
    }

    else if (event_base == WIFI_EVENT &&
             event_id == WIFI_EVENT_STA_DISCONNECTED) {

        xEventGroupClearBits(
            wifi_event_group,
            WIFI_CONNECTED_BIT
        );

        ESP_LOGW(TAG, "Wi-Fi disconnected. Reconnecting...");
        esp_wifi_connect();
    }

    else if (event_base == IP_EVENT &&
             event_id == IP_EVENT_STA_GOT_IP) {

        ip_event_got_ip_t *event =
            (ip_event_got_ip_t *)event_data;

        ESP_LOGI(TAG, "Wi-Fi connected. IP: " IPSTR,
                 IP2STR(&event->ip_info.ip));

        xEventGroupSetBits(
            wifi_event_group,
            WIFI_CONNECTED_BIT
        );
    }
}


static void wifi_init(void)
{
    wifi_event_group = xEventGroupCreate();

    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());

    esp_netif_create_default_wifi_sta();

    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();

    ESP_ERROR_CHECK(esp_wifi_init(&cfg));

    ESP_ERROR_CHECK(esp_event_handler_register(
        WIFI_EVENT,
        ESP_EVENT_ANY_ID,
        wifi_event_handler,
        NULL
    ));

    ESP_ERROR_CHECK(esp_event_handler_register(
        IP_EVENT,
        IP_EVENT_STA_GOT_IP,
        wifi_event_handler,
        NULL
    ));

    wifi_config_t wifi_config = {0};

    strncpy(
        (char *)wifi_config.sta.ssid,
        WIFI_SSID,
        sizeof(wifi_config.sta.ssid) - 1
    );

    strncpy(
        (char *)wifi_config.sta.password,
        WIFI_PASSWORD,
        sizeof(wifi_config.sta.password) - 1
    );

    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_STA));

    ESP_ERROR_CHECK(esp_wifi_set_config(
        WIFI_IF_STA,
        &wifi_config
    ));

    ESP_ERROR_CHECK(esp_wifi_start());

    ESP_LOGI(TAG, "Connecting to Wi-Fi...");

    xEventGroupWaitBits(
        wifi_event_group,
        WIFI_CONNECTED_BIT,
        pdFALSE,
        pdTRUE,
        portMAX_DELAY
    );
}


/* ------------ SOIL MOISTURE SENSOR ------------ */

static void soil_sensor_init(void)
{
    adc_oneshot_unit_init_cfg_t unit_config = {
        .unit_id = ADC_UNIT_1,
    };

    ESP_ERROR_CHECK(adc_oneshot_new_unit(
        &unit_config,
        &adc_handle
    ));

    adc_oneshot_chan_cfg_t channel_config = {
        .atten = ADC_ATTEN_DB_12,
        .bitwidth = ADC_BITWIDTH_12,
    };

    ESP_ERROR_CHECK(adc_oneshot_config_channel(
        adc_handle,
        SOIL_ADC_CHANNEL,
        &channel_config
    ));
}


static int read_soil_moisture(void)
{
    int raw = 0;
    int total = 0;

    // Average 10 ADC readings
    for (int i = 0; i < 10; i++) {

        ESP_ERROR_CHECK(adc_oneshot_read(
            adc_handle,
            SOIL_ADC_CHANNEL,
            &raw
        ));

        total += raw;

        vTaskDelay(pdMS_TO_TICKS(10));
    }

    raw = total / 10;

    // Convert raw ADC reading to percentage
    int moisture =
        (SOIL_DRY_RAW - raw) * 100 /
        (SOIL_DRY_RAW - SOIL_WET_RAW);

    if (moisture < 0) moisture = 0;
    if (moisture > 100) moisture = 100;

    ESP_LOGI(TAG, "Soil ADC: %d | Moisture: %d%%",
             raw, moisture);

    return moisture;
}


/* ------------ DHT11 SENSOR ------------ */

static bool wait_for_dht_level(int level, int timeout_us)
{
    int64_t start = esp_timer_get_time();

    while (gpio_get_level(DHT_PIN) != level) {

        if (esp_timer_get_time() - start > timeout_us) {
            return false;
        }
    }

    return true;
}
static bool read_dht11(int *temperature, int *humidity)
{
    uint8_t data[5] = {0};

    ESP_LOGI(TAG, "DHT11 idle level: %d", gpio_get_level(DHT_PIN));

    if (gpio_get_level(DHT_PIN) != 1) {
        ESP_LOGW(TAG, "DHT11 data line is LOW at idle");
        return false;
    }

    // Send start signal
    gpio_set_direction(DHT_PIN, GPIO_MODE_OUTPUT_OD);

    gpio_set_level(DHT_PIN, 0);
    esp_rom_delay_us(18000);

    gpio_set_level(DHT_PIN, 1);
    esp_rom_delay_us(30);

    // Release data line
    gpio_set_direction(DHT_PIN, GPIO_MODE_INPUT);

    // Wait for DHT11 response
    if (!wait_for_dht_level(0, 150)) {
        ESP_LOGW(TAG, "DHT11 response LOW timeout");
        return false;
    }

    if (!wait_for_dht_level(1, 150)) {
        ESP_LOGW(TAG, "DHT11 response HIGH timeout");
        return false;
    }

    if (!wait_for_dht_level(0, 150)) {
        ESP_LOGW(TAG, "DHT11 response end timeout");
        return false;
    }

    // Read 40 bits
    for (int i = 0; i < 40; i++) {

        // Wait for the beginning of the HIGH pulse
        if (!wait_for_dht_level(1, 150)) {
            ESP_LOGW(TAG, "Bit %d: HIGH timeout", i);
            return false;
        }

        data[i / 8] <<= 1;

        if (i == 39) {

    // Sample final bit at approximately 50 us
    esp_rom_delay_us(50);

    if (gpio_get_level(DHT_PIN) == 1) {
        data[i / 8] |= 1;
    }

} else {

            int64_t pulse_start = esp_timer_get_time();

            // Wait for falling edge
            if (!wait_for_dht_level(0, 150)) {
                ESP_LOGW(TAG, "Bit %d: Falling edge timeout", i);
                return false;
            }

            int pulse_duration =
                (int)(esp_timer_get_time() - pulse_start);

            if (pulse_duration > 40) {
                data[i / 8] |= 1;
            }
        }
    }

    ESP_LOGI(TAG,
         "Raw DHT11: %02X %02X %02X %02X %02X",
         data[0], data[1], data[2], data[3], data[4]);

    // Checksum validation
    uint8_t checksum =
        (uint8_t)(data[0] + data[1] + data[2] + data[3]);

    if (checksum != data[4]) {
        ESP_LOGW(TAG,
                 "DHT11 checksum error: calculated=%u received=%u",
                 checksum, data[4]);
        return false;
    }

    *humidity = data[0];
    *temperature = data[2];

    ESP_LOGI(TAG,
             "DHT11 Reading: Temperature=%d C, Humidity=%d%%",
             *temperature, *humidity);

    return true;
}
/* ------------ SEND DATA TO BACKEND ------------ */

static void send_sensor_data(
    int soil_moisture,
    int temperature,
    int humidity)
{
    char json_data[128];

    snprintf(
        json_data,
        sizeof(json_data),
        "{\"soilMoisture\":%d,\"temperature\":%d,\"humidity\":%d}",
        soil_moisture,
        temperature,
        humidity
    );

    esp_http_client_config_t config = {
        .url = API_URL,
        .method = HTTP_METHOD_POST,
        .timeout_ms = 5000,
    };

    esp_http_client_handle_t client =
        esp_http_client_init(&config);

    if (client == NULL) {
        ESP_LOGE(TAG, "Failed to initialize HTTP client");
        return;
    }

    esp_http_client_set_header(
        client,
        "Content-Type",
        "application/json"
    );

    esp_http_client_set_post_field(
        client,
        json_data,
        strlen(json_data)
    );

    esp_err_t err = esp_http_client_perform(client);

    if (err == ESP_OK) {

        int status =
            esp_http_client_get_status_code(client);

        ESP_LOGI(TAG, "HTTP response status: %d", status);

        if (status >= 200 && status < 300) {
            ESP_LOGI(TAG, "Sensor data uploaded successfully!");
        } else {
            ESP_LOGW(TAG, "Backend returned HTTP %d", status);
        }

    } else {

        ESP_LOGE(TAG, "HTTP request failed: %s",
                 esp_err_to_name(err));
    }

    esp_http_client_cleanup(client);
}


/* ------------ MAIN APPLICATION ------------ */

void app_main(void)
{
    // Initialize NVS
    esp_err_t ret = nvs_flash_init();

    if (ret == ESP_ERR_NVS_NO_FREE_PAGES ||
        ret == ESP_ERR_NVS_NEW_VERSION_FOUND) {

        ESP_ERROR_CHECK(nvs_flash_erase());
        ret = nvs_flash_init();
    }

    ESP_ERROR_CHECK(ret);

    ESP_LOGI(TAG, "Smart Plant Monitoring System starting");

    // Initialize sensors
    soil_sensor_init();

    gpio_config_t dht_config = {
        .pin_bit_mask = (1ULL << DHT_PIN),
        .mode = GPIO_MODE_INPUT,
        .pull_up_en = GPIO_PULLUP_ENABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type = GPIO_INTR_DISABLE,
    };

    ESP_ERROR_CHECK(gpio_config(&dht_config));

    // Connect to Wi-Fi
    wifi_init();

    ESP_LOGI(TAG, "Plant monitoring system is running!");
    while (1)
    {
    // Read actual soil moisture sensor
    int soil_moisture = read_soil_moisture();

    // Default DHT11 demonstration values
    int temperature = DEMO_TEMPERATURE;
    int humidity = DEMO_HUMIDITY;

    int actual_temperature = 0;
    int actual_humidity = 0;

    // Attempt to read actual DHT11
    if (read_dht11(&actual_temperature, &actual_humidity))
    {
        temperature = actual_temperature;
        humidity = actual_humidity;

        ESP_LOGI(TAG, "Using actual DHT11 readings");
    }
    else
    {
        ESP_LOGW(TAG, "DHT11 unavailable. Using demo values.");
    }

    // Display complete sensor readings
    ESP_LOGI(TAG,
             "Soil: %d%% | Temperature: %d C | Humidity: %d%%",
             soil_moisture,
             temperature,
             humidity);

    // Upload data regardless of DHT11 availability
    send_sensor_data(
        soil_moisture,
        temperature,
        humidity
    );

    // Wait 5 seconds
    vTaskDelay(pdMS_TO_TICKS(5000));
    }
}