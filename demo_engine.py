"""
Intelligent Demo Engine for ProjectForge AI.
Generates rich, realistic engineering project blueprints without an API key.
"""
import json
import re
import difflib

# ── Preset Database ──────────────────────────────────────────────────────────

PRESETS = {
    "smart_irrigation": {
        "id": "smart_irrigation",
        "keywords": ["irrigation", "soil", "water", "plant", "agriculture", "farming",
                     "moisture", "crop", "garden", "drip", "watering"],
        "project_name": "Smart AI-Based Irrigation and Soil Telemetry System",
        "domain": "IoT / Agriculture",
        "difficulty": "Beginner",
        "platform": "ESP32",
        "estimated_cost": "Rs.1,410 (~$17)",
        "estimated_cost_value": 1410,
        "feasibility_score": 98,
        "build_time_hours": "4 - 6 Hours",
        "overview": {
            "objective": "Automate plant watering based on real-time soil moisture, ambient temperature, and humidity while providing live telemetry to a cloud dashboard.",
            "problem_solved": "Over-watering and under-watering cause crop failure and waste 50% of water in timer-based setups. This system applies water only when root zone actually needs it.",
            "target_users": "Smart agriculture hobbyists, home gardeners, hackathon participants, greenhouse operators, and urban farmers.",
            "how_it_works": "A capacitive soil sensor continuously measures soil moisture. The ESP32 reads the ADC signal, evaluates DHT11 temperature/humidity, and triggers a 5V relay to run the pump when moisture < 30%. Live telemetry goes to OLED + Wi-Fi cloud."
        },
        "requirements": {
            "hardware": [
                "ESP32 NodeMCU Wi-Fi + BLE DevKit V1",
                "Capacitive Soil Moisture Sensor v1.2",
                "DHT11 Digital Temperature & Humidity Sensor",
                "5V 1-Channel Optoisolated Relay Module",
                "Mini 5V Submersible DC Water Pump + 1m Tube",
                "0.96 inch I2C OLED Display (SSD1306 128x64)",
                "5V 2A USB Power Adapter",
                "830-Point Breadboard + Jumper Wires"
            ],
            "software": [
                "Arduino IDE 2.x or VS Code + PlatformIO",
                "ESP32 Core Board Library",
                "Adafruit SSD1306 + GFX Display Libraries",
                "DHT Sensor Library by Adafruit",
                "Blynk IoT / Adafruit IO / MQTT Cloud Broker"
            ],
            "functional": [
                "Sample soil moisture every 10 seconds with moving-average filtering",
                "Auto-trigger pump when moisture drops below 30% for 3 consecutive readings",
                "Safety timeout: automatically shut off pump after 12 seconds",
                "Display live metrics on OLED: Moisture %, Temp C, Humidity %, Pump Status",
                "Push real-time alert notifications to smartphone via Wi-Fi"
            ],
            "non_functional": [
                "Power efficiency: Use ESP32 light-sleep between sensor polling cycles",
                "Durability: Capacitive probe avoids electrolysis degradation of resistive probes",
                "Fail-safe: Relay default state is Normally Open (NO) - power failures never flood plants"
            ]
        },
        "components": [
            {"component": "ESP32 DevKit V1 (Wi-Fi + BLE)", "quantity": 1, "purpose": "Main controller, sensor sampling, relay logic & Wi-Fi telemetry", "estimated_cost": "Rs.450", "cost_num": 450, "alternative": "ESP8266 NodeMCU (Rs.280)"},
            {"component": "Capacitive Soil Moisture Sensor v1.2", "quantity": 1, "purpose": "Measures volumetric water content without probe corrosion", "estimated_cost": "Rs.120", "cost_num": 120, "alternative": "Resistive Probe (Rs.60 - shorter life)"},
            {"component": "DHT11 Temp & Humidity Sensor", "quantity": 1, "purpose": "Monitors ambient climate & heat stress on plants", "estimated_cost": "Rs.110", "cost_num": 110, "alternative": "DHT22 / BME280 (Rs.280)"},
            {"component": "5V 1-Channel Optoisolated Relay", "quantity": 1, "purpose": "Switches high-current DC water pump safely", "estimated_cost": "Rs.70", "cost_num": 70, "alternative": "IRF520 MOSFET Module (Rs.60)"},
            {"component": "5V Mini Submersible Pump + Tube", "quantity": 1, "purpose": "Delivers water from reservoir to plant soil", "estimated_cost": "Rs.140", "cost_num": 140, "alternative": "12V Solenoid Valve (Rs.290)"},
            {"component": "0.96 inch I2C OLED (SSD1306)", "quantity": 1, "purpose": "On-device visual dashboard for moisture, temp, and status", "estimated_cost": "Rs.210", "cost_num": 210, "alternative": "16x2 I2C LCD (Rs.190)"},
            {"component": "5V 2A Power Adapter + USB Cable", "quantity": 1, "purpose": "Provides clean power to ESP32 and pump", "estimated_cost": "Rs.150", "cost_num": 150, "alternative": "Standard Phone Charger (Rs.0)"},
            {"component": "830-Point Breadboard + Jumper Wires", "quantity": 1, "purpose": "Solderless prototyping connections", "estimated_cost": "Rs.160", "cost_num": 160, "alternative": "Custom Protoboard (Rs.90)"}
        ],
        "budget_analysis": {
            "total_cost": "Rs.1,410",
            "status": "Affordable Build",
            "cost_saving_tips": [
                "Reuse an existing 5V mobile USB charger instead of buying a dedicated power adapter to save Rs.150.",
                "Use ESP8266 NodeMCU if Bluetooth is not needed, saving Rs.170.",
                "Skip the OLED display and rely purely on the mobile dashboard to save Rs.210."
            ]
        },
        "circuit_guidance": {
            "microcontroller": "ESP32 DevKit V1",
            "connections": [
                {"source": "Capacitive Soil Sensor", "pin": "VCC", "target": "ESP32", "target_pin": "3.3V", "color": "#ef4444", "description": "3.3V power to prevent ADC clipping"},
                {"source": "Capacitive Soil Sensor", "pin": "GND", "target": "ESP32", "target_pin": "GND", "color": "#64748b", "description": "Common ground rail"},
                {"source": "Capacitive Soil Sensor", "pin": "AOUT", "target": "ESP32", "target_pin": "GPIO34 (ADC1)", "color": "#eab308", "description": "Analog soil moisture voltage"},
                {"source": "DHT11 Sensor", "pin": "VCC", "target": "ESP32", "target_pin": "3.3V", "color": "#ef4444", "description": "3.3V power"},
                {"source": "DHT11 Sensor", "pin": "GND", "target": "ESP32", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "DHT11 Sensor", "pin": "DATA", "target": "ESP32", "target_pin": "GPIO27", "color": "#3b82f6", "description": "One-wire digital data"},
                {"source": "OLED Display", "pin": "VCC", "target": "ESP32", "target_pin": "3.3V", "color": "#ef4444", "description": "3.3V power"},
                {"source": "OLED Display", "pin": "GND", "target": "ESP32", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "OLED Display", "pin": "SCL", "target": "ESP32", "target_pin": "GPIO22 (SCL)", "color": "#a855f7", "description": "I2C clock with internal pullup"},
                {"source": "OLED Display", "pin": "SDA", "target": "ESP32", "target_pin": "GPIO21 (SDA)", "color": "#06b6d4", "description": "I2C data with internal pullup"},
                {"source": "5V Relay Module", "pin": "VCC", "target": "Power Rail", "target_pin": "5V VIN", "color": "#ef4444", "description": "5V coil supply"},
                {"source": "5V Relay Module", "pin": "GND", "target": "ESP32", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "5V Relay Module", "pin": "IN", "target": "ESP32", "target_pin": "GPIO26", "color": "#10b981", "description": "Active-low digital control signal"},
                {"source": "Water Pump (+)", "pin": "Positive Red", "target": "Relay", "target_pin": "COM (Common)", "color": "#f97316", "description": "Switched through relay NO contact"},
                {"source": "Water Pump (-)", "pin": "Negative Black", "target": "Power Rail", "target_pin": "GND", "color": "#64748b", "description": "Direct ground connection"}
            ],
            "visual_nodes": [
                {"id": "mcu", "name": "ESP32 DevKit V1", "type": "mcu", "x": 270, "y": 150, "pins": ["3.3V", "5V/VIN", "GND", "GPIO34", "GPIO27", "GPIO26", "GPIO21", "GPIO22"]},
                {"id": "sensor_soil", "name": "Capacitive Soil Sensor", "type": "sensor", "x": 40, "y": 40, "pins": ["VCC", "GND", "AOUT"]},
                {"id": "sensor_dht", "name": "DHT11 Temp & Humidity", "type": "sensor", "x": 40, "y": 220, "pins": ["VCC", "GND", "DATA"]},
                {"id": "display_oled", "name": "0.96in OLED SSD1306", "type": "display", "x": 520, "y": 40, "pins": ["VCC", "GND", "SCL", "SDA"]},
                {"id": "actuator_relay", "name": "5V 1-Ch Relay", "type": "actuator", "x": 520, "y": 220, "pins": ["VCC", "GND", "IN", "COM", "NO"]},
                {"id": "actuator_pump", "name": "Submersible Pump", "type": "output", "x": 520, "y": 360, "pins": ["+ Red Wire", "- Black Wire"]}
            ],
            "notes": "CRITICAL: Never power the 5V water pump directly from an ESP32 GPIO. Always use the relay module to isolate inductive flyback voltage."
        },
        "implementation_steps": [
            {"step": 1, "title": "Component Verification & Driver Setup", "description": "Inspect all parts. Connect ESP32 via USB. Install CP2102/CH340 driver. Confirm COM port in Arduino IDE.", "time_est": "20 mins", "completed": False},
            {"step": 2, "title": "Sensor Dry/Wet Calibration", "description": "Flash raw analogRead sketch. Record ADC reading in air (~3200) and submerged in water (~1400). Store calibration constants.", "time_est": "40 mins", "completed": False},
            {"step": 3, "title": "Breadboard Wiring Assembly", "description": "Wire soil sensor, DHT11, and OLED per the pin-connection diagram. Keep sensor wires away from pump power lines to avoid noise.", "time_est": "45 mins", "completed": False},
            {"step": 4, "title": "Relay and Pump Integration", "description": "Connect relay IN to GPIO26. Wire pump through relay COM -> NO contacts. Test manual relay switching before connecting the pump.", "time_est": "30 mins", "completed": False},
            {"step": 5, "title": "Main Firmware Upload", "description": "Flash the full irrigation firmware with moisture thresholds, DHT reading, OLED rendering, and safety timers.", "time_est": "60 mins", "completed": False},
            {"step": 6, "title": "Wi-Fi Cloud Dashboard Setup", "description": "Configure Blynk/MQTT credentials. Test real-time data push to mobile app and verify alert notifications.", "time_est": "45 mins", "completed": False}
        ],
        "sample_code": {
            "language": "C++ (Arduino)",
            "filename": "smart_irrigation.ino",
            "code": """#include <DHT.h>
#include <Wire.h>
#include <Adafruit_SSD1306.h>

// ---- Pin Definitions ----
#define SOIL_PIN      34   // ADC1 - Capacitive Soil Moisture Sensor
#define DHT_PIN       27   // DHT11 Data Pin
#define RELAY_PIN     26   // Relay IN (Active LOW)
#define OLED_SDA      21
#define OLED_SCL      22

// ---- Calibration ----
#define SOIL_DRY_VAL  3200
#define SOIL_WET_VAL  1400
#define MOIST_THRESH  30   // % - trigger pump below this

// ---- Safety ----
#define PUMP_ON_MS    12000  // 12 seconds max pump runtime

DHT dht(DHT_PIN, DHT11);
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

bool pumpActive = false;
unsigned long pumpStartMs = 0;
int dryReadings = 0;

int readMoisturePercent() {
  int raw = analogRead(SOIL_PIN);
  raw = constrain(raw, SOIL_WET_VAL, SOIL_DRY_VAL);
  return map(raw, SOIL_DRY_VAL, SOIL_WET_VAL, 0, 100);
}

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, HIGH);  // Relay OFF (active LOW)

  dht.begin();
  Wire.begin(OLED_SDA, OLED_SCL);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);
  Serial.println("ProjectForge AI - Smart Irrigation Started");
}

void loop() {
  int moisture = readMoisturePercent();
  float temp = dht.readTemperature();
  float hum  = dht.readHumidity();

  // Safety: auto-shutoff after PUMP_ON_MS
  if (pumpActive && (millis() - pumpStartMs >= PUMP_ON_MS)) {
    digitalWrite(RELAY_PIN, HIGH);
    pumpActive = false;
    dryReadings = 0;
    Serial.println("[SAFETY] Pump auto-shutoff triggered.");
  }

  // Threshold logic: 3 consecutive dry readings
  if (moisture < MOIST_THRESH) dryReadings++;
  else dryReadings = 0;

  if (dryReadings >= 3 && !pumpActive) {
    digitalWrite(RELAY_PIN, LOW);   // Activate relay
    pumpActive = true;
    pumpStartMs = millis();
    Serial.printf("[PUMP ON] Moisture=%d%% Temp=%.1fC\n", moisture, temp);
  }

  // OLED Dashboard
  oled.clearDisplay();
  oled.setCursor(0, 0);  oled.setTextSize(1);
  oled.printf("SOIL: %d%%", moisture);
  oled.setCursor(0, 16); oled.printf("TEMP: %.1f C  HUM: %.0f%%", temp, hum);
  oled.setCursor(0, 32); oled.printf("PUMP: %s", pumpActive ? "RUNNING" : "IDLE");
  oled.display();

  Serial.printf("Moisture:%d%% T:%.1f H:%.0f Pump:%s\n",
                moisture, temp, hum, pumpActive ? "ON" : "OFF");
  delay(10000);  // Sample every 10 seconds
}"""
        },
        "market_analysis": {
            "existing_projects": [
                "Rachio Smart Irrigation Controller ($100-$200) - commercial 12-zone system",
                "Arduino Drip Irrigation (Hackster.io) - basic moisture threshold control",
                "Blynk Plant Watering Bot - cloud-connected but no OLED and no calibration"
            ],
            "market_gaps": [
                "No offline fallback: most commercial solutions require constant Wi-Fi",
                "No real-time soil EC (electrical conductivity) measurement for fertilizer optimization",
                "No ML-based predictive watering based on weather forecast API integration"
            ],
            "innovation_opportunities": [
                "Integrate a weather API (OpenWeatherMap) to skip watering when rain is forecast",
                "Add TDS (total dissolved solids) sensor to measure soil nutrient levels",
                "Deploy a TinyML model on ESP32 to predict optimal watering schedule from historical data",
                "Build a LoRa mesh network version for large farmlands beyond Wi-Fi range"
            ]
        }
    },
    "gas_leak_detector": {
        "id": "gas_leak_detector",
        "keywords": ["gas", "leak", "lpg", "smoke", "fire", "alarm", "hazard", "mq2", "detector", "safety"],
        "project_name": "Smart Gas Leak Detection and Emergency Alert System",
        "domain": "Safety and Security / IoT",
        "difficulty": "Beginner",
        "platform": "Arduino Uno",
        "estimated_cost": "Rs.730 (~$9)",
        "estimated_cost_value": 730,
        "feasibility_score": 99,
        "build_time_hours": "2 - 3 Hours",
        "overview": {
            "objective": "Detect hazardous gas concentration levels (LPG, methane, smoke) and immediately trigger audible alarms, visual alerts, and smartphone notifications.",
            "problem_solved": "Domestic LPG leaks cause hundreds of fatalities every year. Early detection with automatic alerts can prevent explosions and save lives.",
            "target_users": "Households, restaurant kitchens, laboratories, industrial storage facilities.",
            "how_it_works": "The MQ-2 gas sensor outputs an analog voltage proportional to gas concentration. The Arduino samples this every second and triggers a buzzer, LED alert, and SMS/call via GSM module when gas PPM exceeds the safety threshold."
        },
        "requirements": {
            "hardware": [
                "Arduino Uno R3 (ATmega328P)",
                "MQ-2 Flammable Gas & Smoke Sensor Module",
                "Active Buzzer Module (85dB)",
                "Red LED + 220 Ohm Resistor",
                "16x2 I2C Character LCD Display",
                "HC-05 Bluetooth Module (optional for mobile alerts)",
                "9V DC Adapter or 9V Battery with clip",
                "830-Point Breadboard + Jumper Wires"
            ],
            "software": [
                "Arduino IDE 2.x",
                "LiquidCrystal_I2C Library",
                "SoftwareSerial Library (for HC-05)",
                "Serial Bluetooth Terminal App (Android/iOS)"
            ],
            "functional": [
                "Continuously monitor gas sensor output at 1-second intervals",
                "Display PPM level and sensor status on 16x2 LCD screen",
                "Trigger 85dB buzzer alert when gas level exceeds DANGER threshold",
                "Flash red LED at 5 Hz during gas detection emergency",
                "Send Bluetooth alert message to paired smartphone"
            ],
            "non_functional": [
                "Warm-up time: Allow 60 seconds for MQ-2 heater element to stabilize",
                "Reliability: Use hardware interrupt for instant trigger instead of polling",
                "Power backup: Include 9V battery fallback in case of main power cut"
            ]
        },
        "components": [
            {"component": "Arduino Uno R3", "quantity": 1, "purpose": "Main microcontroller for sampling and control", "estimated_cost": "Rs.450", "cost_num": 450, "alternative": "Arduino Nano (Rs.220)"},
            {"component": "MQ-2 Gas & Smoke Sensor Module", "quantity": 1, "purpose": "Detects LPG, methane, smoke concentration", "estimated_cost": "Rs.140", "cost_num": 140, "alternative": "MQ-6 Isobutane Sensor (Rs.140)"},
            {"component": "Active Buzzer Module", "quantity": 1, "purpose": "Audible alarm at 85dB", "estimated_cost": "Rs.40", "cost_num": 40, "alternative": "Passive Piezo (Rs.35)"},
            {"component": "16x2 I2C LCD Display", "quantity": 1, "purpose": "Shows gas PPM level and status", "estimated_cost": "Rs.190", "cost_num": 190, "alternative": "OLED SSD1306 (Rs.210)"},
            {"component": "Red LED + 220 Ohm Resistor", "quantity": 1, "purpose": "Visual flashing danger indicator", "estimated_cost": "Rs.10", "cost_num": 10, "alternative": "RGB LED Module (Rs.30)"},
            {"component": "Breadboard + Jumper Wires", "quantity": 1, "purpose": "Prototyping connections", "estimated_cost": "Rs.160", "cost_num": 160, "alternative": "Protoboard (Rs.90)"}
        ],
        "budget_analysis": {
            "total_cost": "Rs.990",
            "status": "Very Affordable Safety Build",
            "cost_saving_tips": [
                "Use Arduino Nano instead of Uno to save Rs.230 while keeping same functionality.",
                "Skip the Bluetooth module and add a local siren only for a standalone Rs.500 build.",
                "Re-use leftover LEDs and resistors from existing component kits."
            ]
        },
        "circuit_guidance": {
            "microcontroller": "Arduino Uno R3",
            "connections": [
                {"source": "MQ-2 Sensor", "pin": "VCC", "target": "Arduino", "target_pin": "5V", "color": "#ef4444", "description": "5V supply for sensor heater element"},
                {"source": "MQ-2 Sensor", "pin": "GND", "target": "Arduino", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "MQ-2 Sensor", "pin": "AOUT", "target": "Arduino", "target_pin": "A0 (Analog)", "color": "#eab308", "description": "Analog gas concentration voltage"},
                {"source": "MQ-2 Sensor", "pin": "DOUT", "target": "Arduino", "target_pin": "D2 (Digital)", "color": "#3b82f6", "description": "Digital threshold interrupt pin"},
                {"source": "Active Buzzer", "pin": "VCC", "target": "Arduino", "target_pin": "D8", "color": "#10b981", "description": "Digital PWM output to drive buzzer"},
                {"source": "Active Buzzer", "pin": "GND", "target": "Arduino", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "Red LED + 220R", "pin": "Anode (+)", "target": "Arduino", "target_pin": "D9 (PWM)", "color": "#f97316", "description": "PWM pin for flashing LED"},
                {"source": "LCD I2C", "pin": "VCC", "target": "Arduino", "target_pin": "5V", "color": "#ef4444", "description": "5V supply"},
                {"source": "LCD I2C", "pin": "GND", "target": "Arduino", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "LCD I2C", "pin": "SDA", "target": "Arduino", "target_pin": "A4 (SDA)", "color": "#a855f7", "description": "I2C data"},
                {"source": "LCD I2C", "pin": "SCL", "target": "Arduino", "target_pin": "A5 (SCL)", "color": "#06b6d4", "description": "I2C clock"}
            ],
            "visual_nodes": [
                {"id": "mcu", "name": "Arduino Uno R3", "type": "mcu", "x": 270, "y": 150, "pins": ["5V", "GND", "A0", "D2", "D8", "D9", "A4", "A5"]},
                {"id": "sensor_mq2", "name": "MQ-2 Gas Sensor", "type": "sensor", "x": 40, "y": 80, "pins": ["VCC", "GND", "AOUT", "DOUT"]},
                {"id": "output_buzzer", "name": "Active Buzzer", "type": "output", "x": 520, "y": 40, "pins": ["VCC", "GND"]},
                {"id": "output_led", "name": "Red LED + 220R", "type": "output", "x": 520, "y": 180, "pins": ["Anode", "Cathode"]},
                {"id": "display_lcd", "name": "16x2 I2C LCD", "type": "display", "x": 520, "y": 320, "pins": ["VCC", "GND", "SDA", "SCL"]}
            ],
            "notes": "MQ-2 sensor requires a 60-second warm-up time after power-on. During warm-up, disable alerts to prevent false triggers."
        },
        "implementation_steps": [
            {"step": 1, "title": "Sensor Warm-up and Baseline Reading", "description": "Power the MQ-2 for 60 seconds. Record the clean-air baseline ADC value. Set ALARM_THRESHOLD = baseline * 2.0.", "time_est": "20 mins", "completed": False},
            {"step": 2, "title": "Wire Sensor and Outputs", "description": "Connect MQ-2 AOUT to A0, DOUT to D2 interrupt. Connect buzzer to D8, LED with 220R to D9, LCD I2C to A4/A5.", "time_est": "30 mins", "completed": False},
            {"step": 3, "title": "Flash Detection Firmware", "description": "Upload the gas detection sketch with analog sampling, LCD display, and buzzer/LED alert logic.", "time_est": "40 mins", "completed": False},
            {"step": 4, "title": "Calibrate and Test Safely", "description": "Use a lighter AWAY from flame to release a tiny LPG puff near sensor. Verify alarm triggers immediately. Never test with an open flame.", "time_est": "20 mins", "completed": False}
        ],
        "sample_code": {
            "language": "C++ (Arduino)",
            "filename": "gas_leak_detector.ino",
            "code": """#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// ---- Pin Definitions ----
#define GAS_AOUT_PIN   A0
#define GAS_DOUT_PIN   2    // Interrupt pin
#define BUZZER_PIN     8
#define LED_PIN        9

// ---- Thresholds (calibrate for your environment) ----
#define WARN_THRESHOLD  400  // ADC units - warning level
#define DANGER_THRESHOLD 600 // ADC units - danger level

LiquidCrystal_I2C lcd(0x27, 16, 2);

volatile bool gasAlarm = false;
unsigned long warmupEnd = 0;

void gasInterruptISR() { gasAlarm = true; }

void setup() {
  Serial.begin(9600);
  pinMode(GAS_DOUT_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(GAS_DOUT_PIN), gasInterruptISR, RISING);

  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0); lcd.print("ProjectForge AI");
  lcd.setCursor(0, 1); lcd.print("Warming up 60s...");

  warmupEnd = millis() + 60000;
  Serial.println("Gas Detector - Warming Up MQ-2 (60 seconds)...");
}

void loop() {
  if (millis() < warmupEnd) {
    Serial.print("Warmup remaining: ");
    Serial.print((warmupEnd - millis()) / 1000);
    Serial.println(" s");
    delay(5000);
    return;
  }

  int gasLevel = analogRead(GAS_AOUT_PIN);
  String status = "SAFE";
  bool danger = (gasLevel > DANGER_THRESHOLD) || gasAlarm;
  bool warning = (gasLevel > WARN_THRESHOLD);

  if (danger) {
    status = "DANGER!";
    tone(BUZZER_PIN, 2500);     // 2.5 kHz alarm
    digitalWrite(LED_PIN, HIGH);
    gasAlarm = false;
  } else if (warning) {
    status = "WARNING";
    tone(BUZZER_PIN, 1000);
    delay(200); noTone(BUZZER_PIN);
  } else {
    noTone(BUZZER_PIN);
    digitalWrite(LED_PIN, LOW);
  }

  // LCD Display
  lcd.clear();
  lcd.setCursor(0, 0); lcd.print("Gas Level: " + String(gasLevel));
  lcd.setCursor(0, 1); lcd.print("Status: " + status);

  Serial.printf("Gas ADC: %d | Status: %s\n", gasLevel, status.c_str());
  delay(1000);
}"""
        },
        "market_analysis": {
            "existing_projects": [
                "Commercial LPG Leak Alarms (Rs.500-2000) - simple threshold buzzer, no logging",
                "Arduino Gas Monitor (Instructables) - basic analog read with no smart alerts",
                "IoT Gas Safety Monitor - cloud-only, fails without internet"
            ],
            "market_gaps": [
                "No data logging: existing solutions don't record historical gas level trends",
                "No automatic emergency shutoff valve integration",
                "No multi-gas detection (combining MQ-2, MQ-7, and MQ-135 in one device)"
            ],
            "innovation_opportunities": [
                "Add GSM SIM800L module for automatic SMS/call alerts even without Wi-Fi",
                "Integrate with a motorized gas valve shutoff mechanism for automatic cutoff",
                "Build a multi-sensor array (MQ-2, MQ-7 CO, MQ-135 air quality) for comprehensive safety",
                "Add LoRa communication for coverage in large industrial warehouses"
            ]
        }
    },
    "home_automation": {
        "id": "home_automation",
        "keywords": ["home", "automation", "smart home", "appliance", "relay",
                     "switch", "light", "fan", "socket", "bulb", "remote", "wifi"],
        "project_name": "Smart Home Automation System with App Control",
        "domain": "IoT / Home Automation",
        "difficulty": "Intermediate",
        "platform": "ESP32",
        "estimated_cost": "Rs.1,360 (~$16)",
        "estimated_cost_value": 1360,
        "feasibility_score": 97,
        "build_time_hours": "5 - 8 Hours",
        "overview": {
            "objective": "Control home appliances (lights, fans, sockets) remotely via a smartphone app over Wi-Fi with voice command support.",
            "problem_solved": "Manual switching of home appliances is inconvenient and wastes electricity. Smart automation enables scheduling, remote access, and energy monitoring.",
            "target_users": "Homeowners, renters, students in hostels, people with mobility limitations, smart home enthusiasts.",
            "how_it_works": "ESP32 hosts a web server and connects to Blynk IoT cloud. Four relay channels independently control AC appliances. A mobile app provides real-time ON/OFF toggling from anywhere with internet access."
        },
        "requirements": {
            "hardware": [
                "ESP32 DevKit V1 (Wi-Fi + BLE)",
                "5V 4-Channel Optoisolated Relay Board",
                "HC-SR501 PIR Motion Sensor (auto-off feature)",
                "DHT11 Temperature and Humidity Sensor",
                "0.96 inch I2C OLED Display",
                "5V 3A USB Power Adapter",
                "4x Electrical Junction Connectors",
                "830-Point Breadboard + Jumper Wires"
            ],
            "software": [
                "Arduino IDE 2.x with ESP32 Core",
                "Blynk IoT Library (BlynkSimpleEsp32)",
                "DHT Sensor Library by Adafruit",
                "Adafruit SSD1306 OLED Library",
                "Blynk Mobile App (Android/iOS - free)"
            ],
            "functional": [
                "Control 4 AC appliance channels independently via mobile app",
                "Auto-turn off lights when no motion detected for 5 minutes (PIR integration)",
                "Display room temperature, humidity, and appliance status on OLED",
                "Schedule appliance ON/OFF times via Blynk timer widgets",
                "Manual override via physical push buttons on each relay channel"
            ],
            "non_functional": [
                "Response time: Relay switching within 200ms of mobile app command",
                "Safety: Optoisolated relay board prevents ESP32 from AC mains exposure",
                "Reliability: Auto-reconnect Wi-Fi if connection drops"
            ]
        },
        "components": [
            {"component": "ESP32 DevKit V1", "quantity": 1, "purpose": "Wi-Fi controller, relay logic, sensor hub", "estimated_cost": "Rs.450", "cost_num": 450, "alternative": "ESP8266 NodeMCU (Rs.280)"},
            {"component": "5V 4-Channel Relay Board", "quantity": 1, "purpose": "Safely switches 4 AC appliance channels", "estimated_cost": "Rs.220", "cost_num": 220, "alternative": "2x 2-Channel Relay (Rs.140)"},
            {"component": "PIR Motion Sensor HC-SR501", "quantity": 1, "purpose": "Auto-off trigger when room is empty", "estimated_cost": "Rs.95", "cost_num": 95, "alternative": "RCWL-0516 Radar Sensor (Rs.80)"},
            {"component": "DHT11 Temperature Sensor", "quantity": 1, "purpose": "Room climate monitoring", "estimated_cost": "Rs.110", "cost_num": 110, "alternative": "DHT22 (Rs.280 - higher precision)"},
            {"component": "0.96 inch OLED SSD1306", "quantity": 1, "purpose": "Local status display", "estimated_cost": "Rs.210", "cost_num": 210, "alternative": "16x2 I2C LCD (Rs.190)"},
            {"component": "5V 3A USB Power Adapter", "quantity": 1, "purpose": "Stable power for ESP32 and relays", "estimated_cost": "Rs.150", "cost_num": 150, "alternative": "Existing mobile charger (Rs.0)"},
            {"component": "Breadboard + Jumper Wires", "quantity": 1, "purpose": "Prototype wiring", "estimated_cost": "Rs.160", "cost_num": 160, "alternative": "Custom PCB (Rs.200)"}
        ],
        "budget_analysis": {
            "total_cost": "Rs.1,395",
            "status": "Great Value",
            "cost_saving_tips": [
                "Use an existing USB mobile charger as the power supply to save Rs.150.",
                "Replace ESP32 with ESP8266 if no Bluetooth needed — saves Rs.170.",
                "Skip OLED and use only the mobile app for monitoring to save Rs.210."
            ]
        },
        "circuit_guidance": {
            "microcontroller": "ESP32 DevKit V1",
            "connections": [
                {"source": "4-Channel Relay", "pin": "VCC", "target": "Power Rail", "target_pin": "5V", "color": "#ef4444", "description": "5V for relay coils"},
                {"source": "4-Channel Relay", "pin": "GND", "target": "ESP32", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "4-Channel Relay", "pin": "IN1", "target": "ESP32", "target_pin": "GPIO26", "color": "#6366f1", "description": "Relay 1 control — Light"},
                {"source": "4-Channel Relay", "pin": "IN2", "target": "ESP32", "target_pin": "GPIO27", "color": "#8b5cf6", "description": "Relay 2 control — Fan"},
                {"source": "4-Channel Relay", "pin": "IN3", "target": "ESP32", "target_pin": "GPIO14", "color": "#06b6d4", "description": "Relay 3 control — Socket 1"},
                {"source": "4-Channel Relay", "pin": "IN4", "target": "ESP32", "target_pin": "GPIO12", "color": "#10b981", "description": "Relay 4 control — Socket 2"},
                {"source": "PIR Sensor", "pin": "VCC", "target": "Power Rail", "target_pin": "5V", "color": "#ef4444", "description": "5V power"},
                {"source": "PIR Sensor", "pin": "GND", "target": "ESP32", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "PIR Sensor", "pin": "OUT", "target": "ESP32", "target_pin": "GPIO35", "color": "#f97316", "description": "Motion detection signal"},
                {"source": "DHT11 Sensor", "pin": "VCC", "target": "ESP32", "target_pin": "3.3V", "color": "#ef4444", "description": "3.3V power"},
                {"source": "DHT11 Sensor", "pin": "GND", "target": "ESP32", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "DHT11 Sensor", "pin": "DATA", "target": "ESP32", "target_pin": "GPIO4", "color": "#eab308", "description": "One-wire data"},
                {"source": "OLED Display", "pin": "VCC", "target": "ESP32", "target_pin": "3.3V", "color": "#ef4444", "description": "3.3V power"},
                {"source": "OLED Display", "pin": "GND", "target": "ESP32", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "OLED Display", "pin": "SCL", "target": "ESP32", "target_pin": "GPIO22", "color": "#a855f7", "description": "I2C clock"},
                {"source": "OLED Display", "pin": "SDA", "target": "ESP32", "target_pin": "GPIO21", "color": "#06b6d4", "description": "I2C data"}
            ],
            "visual_nodes": [
                {"id": "mcu", "name": "ESP32 DevKit V1", "type": "mcu", "x": 270, "y": 150, "pins": ["3.3V", "5V/VIN", "GND", "GPIO4", "GPIO12", "GPIO14", "GPIO21", "GPIO22", "GPIO26", "GPIO27", "GPIO35"]},
                {"id": "relay", "name": "4-Channel Relay Board", "type": "actuator", "x": 500, "y": 60, "pins": ["VCC", "GND", "IN1", "IN2", "IN3", "IN4"]},
                {"id": "pir", "name": "PIR Motion Sensor", "type": "sensor", "x": 40, "y": 40, "pins": ["VCC", "GND", "OUT"]},
                {"id": "dht", "name": "DHT11 Sensor", "type": "sensor", "x": 40, "y": 200, "pins": ["VCC", "GND", "DATA"]},
                {"id": "oled", "name": "OLED SSD1306", "type": "display", "x": 40, "y": 340, "pins": ["VCC", "GND", "SCL", "SDA"]}
            ],
            "notes": "CRITICAL: Wire AC appliances through relay COM and NO terminals ONLY after the ESP32 firmware is uploaded and tested. Never connect AC mains while the circuit is on a breadboard."
        },
        "implementation_steps": [
            {"step": 1, "title": "Create Blynk Account and Project", "description": "Sign up at blynk.cloud. Create new template, add 4 Button widgets mapped to Virtual Pins V1-V4. Note your Auth Token.", "time_est": "20 mins", "completed": False},
            {"step": 2, "title": "Breadboard Wiring (Low Voltage)", "description": "Connect all sensors, OLED, and relay control pins to ESP32. Do NOT connect AC appliances yet.", "time_est": "45 mins", "completed": False},
            {"step": 3, "title": "Flash Firmware and Test", "description": "Upload the home automation sketch with your Wi-Fi SSID, password, and Blynk Auth Token. Test all 4 relays via the mobile app.", "time_est": "60 mins", "completed": False},
            {"step": 4, "title": "PIR Auto-off Integration", "description": "Test PIR motion detection. Verify that Relay 1 (lights) auto-turns off after 5 minutes of no motion.", "time_est": "30 mins", "completed": False},
            {"step": 5, "title": "AC Appliance Wiring (with caution)", "description": "Connect low-power AC devices (lamp, fan) through relay terminals. Use proper insulated connectors. Test from app.", "time_est": "45 mins", "completed": False},
            {"step": 6, "title": "Enclose and Final Test", "description": "Mount ESP32 and relay board in a project enclosure. Label each relay channel. Run 24-hour stability test.", "time_est": "60 mins", "completed": False}
        ],
        "sample_code": {
            "language": "C++ (Arduino)",
            "filename": "home_automation.ino",
            "code": """// ProjectForge AI - Smart Home Automation
// Requires: Blynk, DHT, Adafruit SSD1306

#define BLYNK_TEMPLATE_ID  "YOUR_TEMPLATE_ID"
#define BLYNK_AUTH_TOKEN   "YOUR_AUTH_TOKEN"

#include <WiFi.h>
#include <BlynkSimpleEsp32.h>
#include <DHT.h>
#include <Wire.h>
#include <Adafruit_SSD1306.h>

// ---- Pin Definitions ----
#define RELAY1  26   // Light
#define RELAY2  27   // Fan
#define RELAY3  14   // Socket 1
#define RELAY4  12   // Socket 2
#define PIR_PIN 35
#define DHT_PIN  4

// ---- Config ----
const char* ssid     = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
#define PIR_TIMEOUT_MS  300000  // 5 minutes

DHT dht(DHT_PIN, DHT11);
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

bool relayState[4] = {false, false, false, false};
unsigned long lastMotion = 0;
bool motionActive = false;

// Blynk button handlers
BLYNK_WRITE(V1) { relayState[0] = param.asInt(); digitalWrite(RELAY1, !relayState[0]); }
BLYNK_WRITE(V2) { relayState[1] = param.asInt(); digitalWrite(RELAY2, !relayState[1]); }
BLYNK_WRITE(V3) { relayState[2] = param.asInt(); digitalWrite(RELAY3, !relayState[2]); }
BLYNK_WRITE(V4) { relayState[3] = param.asInt(); digitalWrite(RELAY4, !relayState[3]); }

void setup() {
  Serial.begin(115200);
  pinMode(RELAY1, OUTPUT); pinMode(RELAY2, OUTPUT);
  pinMode(RELAY3, OUTPUT); pinMode(RELAY4, OUTPUT);
  // Relays default OFF (active LOW)
  digitalWrite(RELAY1, HIGH); digitalWrite(RELAY2, HIGH);
  digitalWrite(RELAY3, HIGH); digitalWrite(RELAY4, HIGH);

  pinMode(PIR_PIN, INPUT);
  dht.begin();
  Wire.begin(21, 22);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);

  Blynk.begin(BLYNK_AUTH_TOKEN, ssid, password);
  Serial.println("Home Automation System Ready");
}

void loop() {
  Blynk.run();

  // PIR auto-off logic for Light (Relay 1)
  if (digitalRead(PIR_PIN) == HIGH) {
    lastMotion = millis();
    motionActive = true;
  }
  if (motionActive && (millis() - lastMotion > PIR_TIMEOUT_MS) && relayState[0]) {
    relayState[0] = false;
    digitalWrite(RELAY1, HIGH);  // Turn off light
    Blynk.virtualWrite(V1, 0);
    motionActive = false;
    Serial.println("[AUTO-OFF] Light turned off - no motion for 5 min");
  }

  // OLED Update every 5 seconds
  static unsigned long lastOled = 0;
  if (millis() - lastOled > 5000) {
    lastOled = millis();
    float temp = dht.readTemperature();
    float hum  = dht.readHumidity();

    oled.clearDisplay(); oled.setTextColor(SSD1306_WHITE);
    oled.setTextSize(1);
    oled.setCursor(0, 0); oled.printf("Temp:%.1fC Hum:%.0f%%", temp, hum);
    oled.setCursor(0, 16);
    oled.printf("L:%s F:%s S1:%s S2:%s",
      relayState[0]?"ON":"--", relayState[1]?"ON":"--",
      relayState[2]?"ON":"--", relayState[3]?"ON":"--");
    oled.setCursor(0, 32);
    oled.print(motionActive ? "Motion: Active" : "Motion: None");
    oled.display();
  }
}"""
        },
        "market_analysis": {
            "existing_projects": [
                "Amazon Echo + Smart Plug (Rs.3000+) - voice only, requires subscription",
                "Sonoff Wi-Fi Switch (Rs.800-1500) - single channel, closed ecosystem",
                "Arduino Home Automation (Instructables) - serial only, no cloud"
            ],
            "market_gaps": [
                "No energy monitoring: existing DIY solutions don't measure power consumption",
                "No local fallback: most solutions fail completely without internet",
                "No multi-room mesh: single ESP32 solutions have limited range"
            ],
            "innovation_opportunities": [
                "Add INA219 current sensor on each relay to log per-appliance energy consumption",
                "Implement local HTTP API server for LAN control without internet",
                "Add Google Assistant integration via IFTTT or Nabu Casa",
                "Build a multi-room mesh using ESP-NOW protocol across multiple ESP32 nodes"
            ]
        }
    },
    "rfid_attendance": {
        "id": "rfid_attendance",
        "keywords": ["rfid", "attendance", "card", "access", "student", "employee",
                     "register", "log", "tag", "nfc", "id card", "tracking"],
        "project_name": "RFID-Based Smart Attendance System with Excel Logging",
        "domain": "Embedded Systems / Education",
        "difficulty": "Beginner",
        "platform": "Arduino Uno",
        "estimated_cost": "Rs.1,110 (~$13)",
        "estimated_cost_value": 1110,
        "feasibility_score": 96,
        "build_time_hours": "3 - 5 Hours",
        "overview": {
            "objective": "Automate student or employee attendance marking using RFID cards, logging records with timestamps to an SD card or serial monitor.",
            "problem_solved": "Manual attendance is time-consuming, error-prone, and easily manipulated. RFID-based systems provide tamper-proof, instant, and contactless attendance marking.",
            "target_users": "Schools, colleges, offices, labs, libraries, and hackathon check-in desks.",
            "how_it_works": "Each student/employee taps an RFID card on the RC522 reader. The Arduino reads the unique card UID, looks up the name from a registered list, and logs the attendance with a timestamp to the 16x2 LCD and serial monitor."
        },
        "requirements": {
            "hardware": [
                "Arduino Uno R3 (ATmega328P)",
                "RC522 13.56 MHz RFID Reader Module",
                "5x RFID Mifare Classic Cards or Key Fobs",
                "16x2 I2C Character LCD Display",
                "Active 5V Buzzer Module",
                "Green and Red LED with 220 Ohm Resistors",
                "9V DC Adapter",
                "830-Point Breadboard + Jumper Wires"
            ],
            "software": [
                "Arduino IDE 2.x",
                "MFRC522 RFID Library by Miguel Balboa",
                "LiquidCrystal_I2C Library",
                "SPI Library (built-in)"
            ],
            "functional": [
                "Read RFID card UID and match against registered card database",
                "Display student name and attendance status on 16x2 LCD",
                "Buzz once on successful attendance, twice on unregistered card",
                "Flash green LED for valid card, red LED for unknown card",
                "Print CSV-format attendance log to Serial (importable to Excel)"
            ],
            "non_functional": [
                "Response time: Card scan to LCD display within 300ms",
                "Anti-duplicate: Ignore same card scanned within 5-second cooldown window",
                "Power: Operates on 9V battery for portable deployment"
            ]
        },
        "components": [
            {"component": "Arduino Uno R3", "quantity": 1, "purpose": "Main controller for RFID and display logic", "estimated_cost": "Rs.450", "cost_num": 450, "alternative": "Arduino Nano (Rs.220)"},
            {"component": "RC522 RFID Reader + 5 Cards", "quantity": 1, "purpose": "Contactless card reading for attendance", "estimated_cost": "Rs.180", "cost_num": 180, "alternative": "PN532 NFC Module (Rs.450)"},
            {"component": "16x2 I2C LCD Display", "quantity": 1, "purpose": "Shows name, UID, and status in real time", "estimated_cost": "Rs.190", "cost_num": 190, "alternative": "OLED SSD1306 (Rs.210)"},
            {"component": "Active Buzzer Module", "quantity": 1, "purpose": "Audible confirmation/rejection beep", "estimated_cost": "Rs.40", "cost_num": 40, "alternative": "Passive Buzzer (Rs.35)"},
            {"component": "Green + Red LED with 220R", "quantity": 2, "purpose": "Visual valid/invalid card indicator", "estimated_cost": "Rs.20", "cost_num": 20, "alternative": "RGB LED Module (Rs.30)"},
            {"component": "Breadboard + Jumper Wires", "quantity": 1, "purpose": "Prototyping connections", "estimated_cost": "Rs.160", "cost_num": 160, "alternative": "Protoboard (Rs.90)"},
            {"component": "9V DC Adapter", "quantity": 1, "purpose": "Power supply for Arduino", "estimated_cost": "Rs.70", "cost_num": 70, "alternative": "9V Battery (Rs.40)"}
        ],
        "budget_analysis": {
            "total_cost": "Rs.1,110",
            "status": "Excellent Value",
            "cost_saving_tips": [
                "Use Arduino Nano instead of Uno to save Rs.230 with identical functionality.",
                "Use 9V battery instead of adapter for portable standalone deployment.",
                "Skip the buzzer if audio alerts are not needed — saves Rs.40."
            ]
        },
        "circuit_guidance": {
            "microcontroller": "Arduino Uno R3",
            "connections": [
                {"source": "RC522 RFID", "pin": "3.3V", "target": "Arduino", "target_pin": "3.3V", "color": "#ef4444", "description": "3.3V ONLY — 5V will damage the module"},
                {"source": "RC522 RFID", "pin": "GND", "target": "Arduino", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "RC522 RFID", "pin": "RST", "target": "Arduino", "target_pin": "D9", "color": "#f97316", "description": "Reset pin"},
                {"source": "RC522 RFID", "pin": "SDA (SS)", "target": "Arduino", "target_pin": "D10 (SS)", "color": "#6366f1", "description": "SPI Slave Select"},
                {"source": "RC522 RFID", "pin": "SCK", "target": "Arduino", "target_pin": "D13 (SCK)", "color": "#eab308", "description": "SPI Clock"},
                {"source": "RC522 RFID", "pin": "MOSI", "target": "Arduino", "target_pin": "D11 (MOSI)", "color": "#10b981", "description": "SPI Master Out Slave In"},
                {"source": "RC522 RFID", "pin": "MISO", "target": "Arduino", "target_pin": "D12 (MISO)", "color": "#06b6d4", "description": "SPI Master In Slave Out"},
                {"source": "LCD I2C", "pin": "VCC", "target": "Arduino", "target_pin": "5V", "color": "#ef4444", "description": "5V supply"},
                {"source": "LCD I2C", "pin": "GND", "target": "Arduino", "target_pin": "GND", "color": "#64748b", "description": "Common ground"},
                {"source": "LCD I2C", "pin": "SDA", "target": "Arduino", "target_pin": "A4 (SDA)", "color": "#a855f7", "description": "I2C data"},
                {"source": "LCD I2C", "pin": "SCL", "target": "Arduino", "target_pin": "A5 (SCL)", "color": "#8b5cf6", "description": "I2C clock"},
                {"source": "Buzzer", "pin": "I/O", "target": "Arduino", "target_pin": "D8", "color": "#f97316", "description": "Buzzer digital control"},
                {"source": "Green LED + 220R", "pin": "Anode", "target": "Arduino", "target_pin": "D6", "color": "#10b981", "description": "Valid card indicator"},
                {"source": "Red LED + 220R", "pin": "Anode", "target": "Arduino", "target_pin": "D7", "color": "#ef4444", "description": "Invalid card indicator"}
            ],
            "visual_nodes": [
                {"id": "mcu", "name": "Arduino Uno R3", "type": "mcu", "x": 260, "y": 140, "pins": ["3.3V", "5V", "GND", "D6", "D7", "D8", "D9", "D10", "D11", "D12", "D13", "A4", "A5"]},
                {"id": "rfid", "name": "RC522 RFID Reader", "type": "sensor", "x": 30, "y": 80, "pins": ["3.3V", "GND", "RST", "SDA", "SCK", "MOSI", "MISO"]},
                {"id": "lcd", "name": "16x2 I2C LCD", "type": "display", "x": 510, "y": 40, "pins": ["VCC", "GND", "SDA", "SCL"]},
                {"id": "buzzer", "name": "Active Buzzer", "type": "output", "x": 510, "y": 200, "pins": ["VCC", "GND", "I/O"]},
                {"id": "leds", "name": "Green + Red LEDs", "type": "output", "x": 510, "y": 330, "pins": ["Green Anode", "Red Anode", "GND"]}
            ],
            "notes": "CRITICAL: RC522 operates at 3.3V only. Connecting to 5V will permanently damage the module. Use Arduino's onboard 3.3V pin only."
        },
        "implementation_steps": [
            {"step": 1, "title": "Wire RC522 to Arduino SPI Bus", "description": "Connect RC522 using 3.3V, GND, RST-D9, SDA-D10, SCK-D13, MOSI-D11, MISO-D12. Double-check voltage before powering.", "time_est": "30 mins", "completed": False},
            {"step": 2, "title": "Read and Register Card UIDs", "description": "Flash UID dump sketch. Tap each RFID card and note the 4-byte UID. Create the name-UID lookup table in firmware.", "time_est": "20 mins", "completed": False},
            {"step": 3, "title": "Wire LCD, Buzzer, and LEDs", "description": "Connect 16x2 LCD via I2C (A4/A5), buzzer to D8, green LED to D6, red LED to D7 with 220R resistors.", "time_est": "30 mins", "completed": False},
            {"step": 4, "title": "Flash Attendance Firmware", "description": "Upload the full firmware with card database, LCD output, buzzer tones, and serial CSV logging.", "time_est": "45 mins", "completed": False},
            {"step": 5, "title": "Test and Validate", "description": "Test all registered cards for correct name display. Test unknown card for rejection. Test 5-second duplicate prevention.", "time_est": "30 mins", "completed": False}
        ],
        "sample_code": {
            "language": "C++ (Arduino)",
            "filename": "rfid_attendance.ino",
            "code": """#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// ---- Pin Definitions ----
#define RST_PIN   9
#define SS_PIN    10
#define BUZZER    8
#define LED_GREEN 6
#define LED_RED   7

// ---- Registered Cards Database ----
const char* knownUIDs[] = {
  "AB12CD34",   // Card 1
  "EF56GH78",   // Card 2
  "IJ90KL12"    // Card 3
};
const char* knownNames[] = {
  "Ravi Kumar",
  "Priya Sharma",
  "Aman Patel"
};
const int CARD_COUNT = 3;
const int COOLDOWN_MS = 5000;  // 5 second anti-duplicate

MFRC522 rfid(SS_PIN, RST_PIN);
LiquidCrystal_I2C lcd(0x27, 16, 2);

unsigned long lastScanTime = 0;
String lastUID = "";
int totalPresent = 0;

String getUID() {
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();
  return uid;
}

void setup() {
  Serial.begin(9600);
  SPI.begin();
  rfid.PCD_Init();
  pinMode(BUZZER, OUTPUT);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_RED, OUTPUT);

  lcd.init(); lcd.backlight();
  lcd.setCursor(0, 0); lcd.print("ProjectForge AI");
  lcd.setCursor(0, 1); lcd.print("Scan your card..");

  // Print CSV header
  Serial.println("UID,Name,Status,Timestamp");
  Serial.println("ProjectForge AI - RFID Attendance System Ready");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;

  String uid = getUID();

  // Duplicate prevention
  if (uid == lastUID && (millis() - lastScanTime < COOLDOWN_MS)) {
    rfid.PICC_HaltA(); return;
  }

  lastUID = uid;
  lastScanTime = millis();

  // Lookup card
  int matchIdx = -1;
  for (int i = 0; i < CARD_COUNT; i++) {
    if (uid == String(knownUIDs[i])) { matchIdx = i; break; }
  }

  lcd.clear();
  if (matchIdx >= 0) {
    totalPresent++;
    Serial.printf("%s,%s,PRESENT,%lu\n", uid.c_str(), knownNames[matchIdx], millis());
    lcd.setCursor(0, 0); lcd.print(knownNames[matchIdx]);
    lcd.setCursor(0, 1); lcd.print("PRESENT #" + String(totalPresent));
    digitalWrite(LED_GREEN, HIGH);
    tone(BUZZER, 1000, 200);
    delay(500); noTone(BUZZER);
    digitalWrite(LED_GREEN, LOW);
  } else {
    Serial.printf("%s,UNKNOWN,REJECTED,%lu\n", uid.c_str(), millis());
    lcd.setCursor(0, 0); lcd.print("UNREGISTERED");
    lcd.setCursor(0, 1); lcd.print("UID: " + uid);
    digitalWrite(LED_RED, HIGH);
    tone(BUZZER, 400, 200); delay(250);
    tone(BUZZER, 400, 200); delay(250); noTone(BUZZER);
    digitalWrite(LED_RED, LOW);
  }

  delay(1500);
  lcd.clear();
  lcd.setCursor(0, 0); lcd.print("Present: " + String(totalPresent));
  lcd.setCursor(0, 1); lcd.print("Scan your card..");
  rfid.PICC_HaltA();
}"""
        },
        "market_analysis": {
            "existing_projects": [
                "Biometric Attendance Machines (Rs.3000-8000) - proprietary, no customisation",
                "Arduino RFID projects (Instructables) - no anti-duplicate, no logging",
                "Google Sheets RFID (with ESP8266) - requires constant internet"
            ],
            "market_gaps": [
                "No offline-first local storage with SD card attendance logs",
                "No face recognition fallback for lost cards",
                "No automated PDF/Excel report generation and email dispatch"
            ],
            "innovation_opportunities": [
                "Add ESP8266 Wi-Fi module to push attendance to Google Sheets in real time",
                "Integrate OV2640 camera for face recognition backup verification",
                "Add SD card module for local daily attendance log files in CSV format",
                "Build a Node.js/Flask web dashboard to view and export attendance reports"
            ]
        }
    }
}


def find_best_preset(idea_text, domain=None, platform=None):
    """Match idea to preset only when there is a strong intentional keyword match."""
    idea_lower = idea_text.lower()
    best_key = None
    best_score = 0

    for key, preset in PRESETS.items():
        score = 0
        for kw in preset["keywords"]:
            # Match whole words only
            if re.search(r'\b' + re.escape(kw) + r'\b', idea_lower):
                score += 2 if len(kw) > 4 else 1
        if score > best_score:
            best_score = score
            best_key = key

    # Require strong match (score >= 2) so custom ideas use dynamic synthesis
    if best_score >= 2:
        return PRESETS[best_key]

    return None


def synthesize_dynamic(idea_text, domain='IoT', budget=2000, difficulty='Beginner', platform='Arduino Uno'):
    '''Advanced dynamic blueprint synthesis engine with 50+ component keyword rules.'''
    idea_lower = idea_text.lower()

    # ── 1. MCU SELECTION ──
    if any(w in idea_lower for w in ['raspberry','linux','camera','vision','face','opencv','image','tensorflow','object detect']):
        mcu='Raspberry Pi 4 Model B (4GB)'; mcu_cost=5500; mcu_platform='Raspberry Pi'; code_lang='Python 3'; code_ext='py'
    elif any(w in idea_lower for w in ['esp32','wifi','wi-fi','iot','cloud','blynk','mqtt','telegram','dashboard','wireless','ble','bluetooth']):
        mcu='ESP32 DevKit V1 (Wi-Fi + BLE)'; mcu_cost=450; mcu_platform='ESP32'; code_lang='C++ (Arduino)'; code_ext='ino'
    elif any(w in idea_lower for w in ['esp8266','nodemcu']):
        mcu='ESP8266 NodeMCU (Wi-Fi)'; mcu_cost=280; mcu_platform='ESP8266'; code_lang='C++ (Arduino)'; code_ext='ino'
    elif any(w in idea_lower for w in ['nano','mini','compact','portable','wearable','lightweight','battery']):
        mcu='Arduino Nano V3.0 (ATmega328P)'; mcu_cost=220; mcu_platform='Arduino Nano'; code_lang='C++ (Arduino)'; code_ext='ino'
    elif any(w in idea_lower for w in ['mega','many pin','industrial']):
        mcu='Arduino Mega 2560 (ATmega2560)'; mcu_cost=650; mcu_platform='Arduino Mega'; code_lang='C++ (Arduino)'; code_ext='ino'
    else:
        mcu='Arduino Uno R3 (ATmega328P)'; mcu_cost=450; mcu_platform='Arduino Uno'; code_lang='C++ (Arduino)'; code_ext='ino'

    # ── 2. SENSOR SELECTION (50+ keyword rules) ──
    sensors = []

    # Temperature / Climate
    if any(w in idea_lower for w in ['temperature','temp','heat','cold','climate','weather','thermal']):
        if any(w in idea_lower for w in ['waterproof','liquid','pipe','outdoor']):
            sensors.append({'name':'DS18B20 Waterproof Temperature Probe','cost':150,'pins':['VCC(3.3-5V)','GND','DATA(One-Wire)'],'purpose':'Waterproof digital temperature probe for liquids and outdoor use'})
        elif any(w in idea_lower for w in ['precise','bme','pressure','altitude']):
            sensors.append({'name':'BME280 Temp/Humidity/Pressure Sensor','cost':350,'pins':['VCC(3.3V)','GND','SCL(I2C)','SDA(I2C)'],'purpose':'Measures temperature, humidity, and barometric pressure with high precision'})
        else:
            sensors.append({'name':'DHT11 Temperature and Humidity Sensor','cost':110,'pins':['VCC(3.3-5V)','GND','DATA(Digital)'],'purpose':'Measures ambient temperature (0-50C) and relative humidity'})

    # Gas / Smoke / Air
    if any(w in idea_lower for w in ['gas','smoke','lpg','methane','propane','leak','combustible','fire','flame']):
        sensors.append({'name':'MQ-2 Gas and Smoke Sensor','cost':140,'pins':['VCC(5V)','GND','AOUT(Analog)','DOUT(Digital)'],'purpose':'Detects LPG, methane, smoke, and combustible gas concentration'})
    if any(w in idea_lower for w in ['air quality','co2','carbon','pollution','aqi','indoor air']):
        sensors.append({'name':'MQ-135 Air Quality Sensor','cost':150,'pins':['VCC(5V)','GND','AOUT(Analog)','DOUT(Digital)'],'purpose':'Detects CO2, ammonia, benzene, and general air quality index'})
    if any(w in idea_lower for w in ['alcohol','breathalyzer','drunk','ethanol']):
        sensors.append({'name':'MQ-3 Alcohol Breath Sensor','cost':140,'pins':['VCC(5V)','GND','AOUT(Analog)','DOUT(Digital)'],'purpose':'Detects alcohol vapour concentration in breath or ambient air'})

    # Distance / Obstacle
    if any(w in idea_lower for w in ['distance','ultrasonic','obstacle','proximity','sonar','collision','parking','range']):
        if any(w in idea_lower for w in ['laser','lidar','precise','vl53']):
            sensors.append({'name':'VL53L0X Time-of-Flight Laser Sensor','cost':350,'pins':['VCC(3.3V)','GND','SCL(I2C)','SDA(I2C)'],'purpose':'Laser time-of-flight distance sensor, 2mm accuracy up to 2m'})
        else:
            sensors.append({'name':'HC-SR04 Ultrasonic Distance Sensor','cost':90,'pins':['VCC(5V)','GND','TRIG(Digital)','ECHO(Digital)'],'purpose':'Sonar distance measurement from 2cm to 400cm'})

    # Motion / PIR
    if any(w in idea_lower for w in ['motion','pir','presence','intruder','burglar','security','human detect','person','occupancy']):
        sensors.append({'name':'HC-SR501 PIR Motion Sensor','cost':95,'pins':['VCC(5-12V)','GND','OUT(3.3V Digital)'],'purpose':'Passive infrared human presence detection up to 7 metres'})

    # Light / LDR
    if any(w in idea_lower for w in ['light','ldr','dark','bright','solar','street light','day','night','luminosity']):
        if any(w in idea_lower for w in ['lux','bh1750','precise']):
            sensors.append({'name':'BH1750 Digital Light Sensor (I2C)','cost':180,'pins':['VCC(3.3-5V)','GND','SCL(I2C)','SDA(I2C)'],'purpose':'Precise lux measurement for ambient light intensity'})
        else:
            sensors.append({'name':'LDR Light Dependent Resistor Module','cost':50,'pins':['VCC(3.3-5V)','GND','DO(Digital)','AO(Analog)'],'purpose':'Detects ambient daylight vs darkness for auto-switching'})
    if any(w in idea_lower for w in ['uv','ultraviolet','sunburn','uvi']):
        sensors.append({'name':'GUVA-S12SD UV Index Sensor','cost':120,'pins':['VCC(3.3-5V)','GND','AOUT(Analog)'],'purpose':'Measures UV index for sun exposure monitoring'})

    # Soil / Water / Agriculture
    if any(w in idea_lower for w in ['soil','moisture','plant','garden','irrigation','crop','farm','agriculture']):
        sensors.append({'name':'Capacitive Soil Moisture Sensor v1.2','cost':120,'pins':['VCC(3.3-5V)','GND','AOUT(Analog)'],'purpose':'Measures soil water content without corrosion'})
    if any(w in idea_lower for w in ['water level','flood','tank','reservoir','rain collect']):
        sensors.append({'name':'Water Level Sensor Module','cost':60,'pins':['VCC(5V)','GND','S(Analog)'],'purpose':'Detects water level percentage in a container'})
    if any(w in idea_lower for w in ['rain','rainfall','precipitation','drizzle']):
        sensors.append({'name':'Rain Drop Detection Sensor','cost':75,'pins':['VCC(3.3-5V)','GND','DO(Digital)','AO(Analog)'],'purpose':'Detects rain presence for automatic irrigation or window control'})
    if any(w in idea_lower for w in ['ph','acid','alkaline','water quality','aquarium','hydroponics','pond','pool']):
        sensors.append({'name':'pH Sensor Module + Probe (BNC)','cost':650,'pins':['VCC(5V)','GND','PO(Analog)'],'purpose':'Measures water pH from 0-14 for quality monitoring'})
    if any(w in idea_lower for w in ['turbidity','clarity','dirty water','tds','dissolved solid']):
        sensors.append({'name':'Turbidity Sensor Module','cost':250,'pins':['VCC(5V)','GND','AOUT(Analog)','DOUT(Digital)'],'purpose':'Measures water clarity and total dissolved solids'})

    # Health / Biometric
    if any(w in idea_lower for w in ['heart rate','pulse','bpm','spo2','oxygen','health','patient']):
        sensors.append({'name':'MAX30102 Pulse Oximeter Sensor','cost':290,'pins':['VIN(3.3-5V)','GND','SCL(I2C)','SDA(I2C)','INT'],'purpose':'Measures SpO2 blood oxygen saturation and heart rate'})
    if any(w in idea_lower for w in ['ecg','electrocardiogram','heart wave','ad8232']):
        sensors.append({'name':'AD8232 ECG Heart Monitor Module','cost':380,'pins':['VCC(3.3V)','GND','OUTPUT(Analog)','LO+','LO-'],'purpose':'Captures ECG waveforms for heart electrical activity monitoring'})
    if any(w in idea_lower for w in ['fingerprint','biometric','r307','r305']):
        sensors.append({'name':'R307 Optical Fingerprint Sensor','cost':750,'pins':['VCC(3.3-5V)','GND','TX(UART)','RX(UART)'],'purpose':'Enrolls and verifies fingerprints for biometric authentication'})
    if any(w in idea_lower for w in ['gesture','hand wave','apds']):
        sensors.append({'name':'APDS-9960 Gesture and Proximity Sensor','cost':380,'pins':['VCC(3.3V)','GND','SCL(I2C)','SDA(I2C)'],'purpose':'Detects hand gestures (up/down/left/right) and proximity'})

    # Motion / IMU
    if any(w in idea_lower for w in ['gyro','accelerometer','imu','tilt','balance','orientation','drone','self-balancing','fall detect']):
        if any(w in idea_lower for w in ['9dof','9-axis','magnetometer','compass','bno']):
            sensors.append({'name':'BNO055 9-DOF Orientation Sensor','cost':1200,'pins':['VCC(3.3-5V)','GND','SCL(I2C)','SDA(I2C)'],'purpose':'9-axis IMU with onboard sensor fusion for absolute orientation'})
        else:
            sensors.append({'name':'MPU6050 6-Axis Gyroscope and Accelerometer','cost':160,'pins':['VCC(3.3-5V)','GND','SCL(I2C)','SDA(I2C)','INT'],'purpose':'3-axis gyroscope plus 3-axis accelerometer for motion tracking'})

    # GPS / Location
    if any(w in idea_lower for w in ['gps','location','latitude','longitude','track','navigation','geofence','vehicle track']):
        sensors.append({'name':'NEO-6M GPS Module with Antenna','cost':480,'pins':['VCC(3.3-5V)','GND','TX(UART)','RX(UART)'],'purpose':'Receives GPS satellite signals for real-time location tracking'})

    # RFID / NFC
    if any(w in idea_lower for w in ['rfid','nfc','card','tag','access control','attendance','contactless','mifare']):
        sensors.append({'name':'RC522 RFID Reader Module','cost':180,'pins':['VCC(3.3V)','GND','RST','SS','SCK','MOSI','MISO'],'purpose':'Reads Mifare RFID cards and tags via SPI interface'})

    # Sound / Audio
    if any(w in idea_lower for w in ['sound','noise','microphone','voice','clap','acoustic','speech']):
        if any(w in idea_lower for w in ['voice','speech','command','recognition']):
            sensors.append({'name':'INMP441 I2S MEMS Microphone','cost':280,'pins':['VCC(3.3V)','GND','SCK(I2S)','WS(I2S)','SD(I2S)'],'purpose':'High-quality digital microphone for voice recognition'})
        else:
            sensors.append({'name':'KY-037 Sound Detection Sensor','cost':60,'pins':['VCC(3.3-5V)','GND','DO(Digital)','AO(Analog)'],'purpose':'Detects sound levels and clap events for sound-triggered actions'})

    # Load / Weight
    if any(w in idea_lower for w in ['weight','load','force','scale','kg','gram','strain']):
        sensors.append({'name':'HX711 Load Cell Amplifier + 5kg Load Cell','cost':220,'pins':['VCC(3.3-5V)','GND','DT(Data)','SCK(Clock)'],'purpose':'Measures weight and force with 24-bit precision'})

    # Power / Energy
    if any(w in idea_lower for w in ['current','power','energy','watt','ampere','voltage','electricity','kwh','smart meter']):
        sensors.append({'name':'INA219 DC Current and Power Monitor (I2C)','cost':180,'pins':['VCC(3.3-5V)','GND','SCL(I2C)','SDA(I2C)'],'purpose':'Measures DC current, voltage, and power consumption with high accuracy'})

    # IR / Remote / Line
    if any(w in idea_lower for w in ['infrared','ir remote','remote control','ir receiver']):
        sensors.append({'name':'VS1838B IR Receiver + Remote','cost':80,'pins':['VCC(5V)','GND','DATA(Digital)'],'purpose':'Receives IR remote control commands for wireless control'})
    if any(w in idea_lower for w in ['line follow','line track','robot line','line sensor']):
        sensors.append({'name':'TCRT5000 IR Line Tracking Sensor (3-ch)','cost':90,'pins':['VCC(5V)','GND','OUT1','OUT2','OUT3'],'purpose':'Detects black/white lines for robot line-following navigation'})

    # Color
    if any(w in idea_lower for w in ['color','colour','rgb detect','sorting','tcs']):
        sensors.append({'name':'TCS34725 RGB Color Sensor (I2C)','cost':280,'pins':['VCC(3.3-5V)','GND','SCL(I2C)','SDA(I2C)','INT'],'purpose':'Detects and classifies object colors with 16-bit precision'})

    # GSM / SMS
    if any(w in idea_lower for w in ['gsm','sms','call','sim800','sim900','cellular','mobile alert','text message']):
        sensors.append({'name':'SIM800L GSM GPRS Module','cost':380,'pins':['VCC(3.7-4.2V)','GND','TX(UART)','RX(UART)','RST'],'purpose':'Sends SMS alerts and makes emergency calls via GSM network'})

    # Touch
    if any(w in idea_lower for w in ['touch','capacitive','ttp','touchpad']):
        sensors.append({'name':'TTP223 Capacitive Touch Sensor','cost':40,'pins':['VCC(2-5.5V)','GND','I/O(Digital)'],'purpose':'Single-point capacitive touch detection for user input'})

    # Flame
    if any(w in idea_lower for w in ['flame','fire detect','flame sensor']):
        sensors.append({'name':'IR Flame Sensor Module','cost':80,'pins':['VCC(3.3-5V)','GND','DO(Digital)','AO(Analog)'],'purpose':'Detects open flames and fire up to 1 metre using infrared'})

    # Default fallback
    if not sensors:
        sensors.append({'name':'DHT11 Temperature and Humidity Sensor','cost':110,'pins':['VCC(3.3-5V)','GND','DATA(Digital)'],'purpose':'Primary environment sensing for temperature and humidity'})

    # ── 3. ACTUATORS ──
    outputs = []
    if any(w in idea_lower for w in ['relay','switch','appliance','ac control','lamp','fan control','socket']):
        if any(w in idea_lower for w in ['4 channel','multiple','home','automation']):
            outputs.append({'name':'5V 4-Channel Optoisolated Relay Board','cost':220,'purpose':'Controls 4 high-power AC or DC appliances independently'})
        else:
            outputs.append({'name':'5V 1-Channel Optoisolated Relay Module','cost':70,'purpose':'Switches one AC or DC appliance safely from MCU GPIO'})
    if any(w in idea_lower for w in ['motor','robot','car','vehicle','wheel','drive','move','dc motor']):
        outputs.append({'name':'L298N Dual H-Bridge Motor Driver Module','cost':170,'purpose':'Drives 2 DC motors with bidirectional speed control via PWM'})
    if any(w in idea_lower for w in ['servo','arm','gripper','pan tilt','door lock','gate','valve']):
        outputs.append({'name':'TowerPro SG90 9g Micro Servo Motor','cost':110,'purpose':'180-degree positional servo for precise mechanical actuation'})
    if any(w in idea_lower for w in ['pump','water pump','irrigation','drip','sprinkler','watering']):
        outputs.append({'name':'Mini 5V Submersible DC Water Pump + Tube','cost':140,'purpose':'Pumps water from reservoir to target on demand'})
    if any(w in idea_lower for w in ['stepper','cnc','precise motion','nema']):
        outputs.append({'name':'28BYJ-48 Stepper Motor + ULN2003 Driver','cost':130,'purpose':'Precision positional motor for exact mechanical positioning'})
    if any(w in idea_lower for w in ['neopixel','led strip','ws2812','rgb led strip','addressable']):
        outputs.append({'name':'WS2812B NeoPixel RGB LED Strip (1m 30 LEDs)','cost':280,'purpose':'Individually addressable RGB LEDs for visual feedback and effects'})
    elif any(w in idea_lower for w in ['led','indicator','blink']):
        outputs.append({'name':'5mm LED Assortment + 220R Resistors','cost':30,'purpose':'Visual status indicators for different system states'})
    if any(w in idea_lower for w in ['buzzer','beep','alarm sound','siren','audio alert']):
        outputs.append({'name':'Active 5V Buzzer Module','cost':40,'purpose':'Audible 2.5 kHz alarm and notification tone generator'})
    if any(w in idea_lower for w in ['speaker','music','play audio','dfplayer','voice output']):
        outputs.append({'name':'DFPlayer Mini MP3 Module + 2W Speaker','cost':220,'purpose':'Plays MP3 audio files from SD card for voice notifications'})

    # ── 4. DISPLAY ──
    display = []
    if any(w in idea_lower for w in ['tft','colour display','color screen','graphic']):
        display.append({'name':'1.8 inch TFT LCD Display ST7735 (SPI)','cost':380,'purpose':'128x160 colour graphic display for rich visual dashboards'})
    elif any(w in idea_lower for w in ['7 segment','seven segment','counter display']):
        display.append({'name':'TM1637 4-Digit 7-Segment Display','cost':120,'purpose':'Numeric 4-digit display for counters, time, and value readouts'})
    elif any(w in idea_lower for w in ['lcd','16x2']):
        display.append({'name':'16x2 I2C Character LCD Display','cost':190,'purpose':'Two-line character LCD for readable sensor readouts'})
    else:
        display.append({'name':'0.96 inch I2C OLED SSD1306 128x64','cost':210,'purpose':'High-contrast OLED for real-time data and system status'})

    # ── 5. COMMS ──
    comms = []
    if any(w in idea_lower for w in ['lora','long range','rural','farmland','wide area']):
        comms.append({'name':'RA-02 SX1278 LoRa 433 MHz Module','cost':380,'purpose':'Long-range wireless communication up to 5 km in open areas'})
    if any(w in idea_lower for w in ['bluetooth','bt','hc-05','phone pair']) and 'esp32' not in idea_lower:
        comms.append({'name':'HC-05 Bluetooth Module','cost':180,'purpose':'Pairs with Android app for wireless serial communication'})
    if any(w in idea_lower for w in ['nrf','2.4ghz','rf module','transceiver']):
        comms.append({'name':'NRF24L01 2.4 GHz RF Transceiver','cost':120,'purpose':'Short-range wireless for multi-node sensor networks'})

    # ── 6. POWER ──
    if any(w in idea_lower for w in ['solar','solar power','renewable','off grid','outdoor power']):
        power = [{'name':'6V 1W Solar Panel + TP4056 + 18650 Battery','cost':480,'purpose':'Solar-powered system with battery backup for outdoor deployment'}]
    elif any(w in idea_lower for w in ['battery','portable','handheld','rechargeable','wearable']):
        power = [{'name':'18650 Li-Ion Battery 3.7V + TP4056 Module','cost':220,'purpose':'Rechargeable battery pack for portable wireless operation'}]
    else:
        power = [{'name':'5V 2A USB Power Adapter + Cable','cost':150,'purpose':'Stable mains power supply for continuous indoor operation'}]

    misc = [{'name':'830-Point Breadboard + 65pc Jumper Wires','cost':160,'purpose':'Solderless breadboard for rapid prototype assembly'}]

    # ── 7. BUILD COMPONENT LIST ──
    all_components = [{'component':mcu,'quantity':1,
        'purpose':'Main microcontroller — reads sensors, executes logic, controls outputs',
        'estimated_cost':'Rs.'+str(mcu_cost),'cost_num':mcu_cost,
        'alternative':'Arduino Nano (Rs.220) for simpler builds without Wi-Fi'}]

    for s in sensors:
        all_components.append({'component':s['name'],'quantity':1,'purpose':s['purpose'],
            'estimated_cost':'Rs.'+str(s['cost']),'cost_num':s['cost'],'alternative':'See catalog for alternatives'})
    for o in outputs:
        all_components.append({'component':o['name'],'quantity':1,'purpose':o['purpose'],
            'estimated_cost':'Rs.'+str(o['cost']),'cost_num':o['cost'],'alternative':'See catalog for alternatives'})
    for d in display:
        all_components.append({'component':d['name'],'quantity':1,'purpose':d['purpose'],
            'estimated_cost':'Rs.'+str(d['cost']),'cost_num':d['cost'],'alternative':'16x2 I2C LCD (Rs.190)'})
    for c in comms:
        all_components.append({'component':c['name'],'quantity':1,'purpose':c['purpose'],
            'estimated_cost':'Rs.'+str(c['cost']),'cost_num':c['cost'],'alternative':'ESP32 built-in Wi-Fi (free)'})
    for p in power:
        all_components.append({'component':p['name'],'quantity':1,'purpose':p['purpose'],
            'estimated_cost':'Rs.'+str(p['cost']),'cost_num':p['cost'],'alternative':'Existing USB charger (Rs.0)'})
    for m in misc:
        all_components.append({'component':m['name'],'quantity':1,'purpose':m['purpose'],
            'estimated_cost':'Rs.160','cost_num':160,'alternative':'Custom Protoboard (Rs.90)'})

    total_cost = sum(c['cost_num'] for c in all_components)

    # ── 8. PROJECT NAME ──
    project_name = idea_text.strip().title()
    if len(project_name) < 12:
        project_name = 'Smart ' + project_name + ' Monitoring and Automation System'
    elif not any(w in project_name.lower() for w in ['system','device','module','bot','monitor','controller','machine']):
        project_name = project_name + ' System'

    # ── 9. CIRCUIT CONNECTIONS ──
    wire_colors = ['#6366f1','#06b6d4','#10b981','#f97316','#eab308','#a855f7','#ef4444','#ec4899']
    connections = []
    visual_nodes = [{'id':'mcu','name':mcu.split('(')[0].strip(),'type':'mcu','x':270,'y':160,
        'pins':['VCC','GND','GPIO0','GPIO1','GPIO2','GPIO3','SDA','SCL']}]
    all_parts = sensors + outputs + display + comms
    for i, part in enumerate(all_parts[:8]):
        ptype = 'sensor' if part in sensors else ('display' if part in display else 'actuator')
        x = 40 if i % 2 == 0 else 510
        y = 40 + (i // 2) * 130
        pname = part['name'].split('(')[0].split('+')[0].strip()
        visual_nodes.append({'id':'part_'+str(i),'name':pname[:22]+('...' if len(pname)>22 else ''),
            'type':ptype,'x':x,'y':y,'pins':part.get('pins',['VCC','GND','DATA'])[:4]})
        col = wire_colors[i % len(wire_colors)]
        pins_list = part.get('pins', ['VCC','GND','DATA'])
        data_pin = next((p for p in pins_list if any(k in p.upper() for k in ['DATA','OUT','SIG','TX','SCL','INT','AOUT','DO'])), 'DATA')
        connections += [
            {'source':pname,'pin':'VCC','target':mcu.split('(')[0].strip(),'target_pin':'3.3V or 5V','color':'#ef4444','description':'Power supply'},
            {'source':pname,'pin':'GND','target':mcu.split('(')[0].strip(),'target_pin':'GND','color':'#64748b','description':'Common ground'},
            {'source':pname,'pin':data_pin,'target':mcu.split('(')[0].strip(),'target_pin':'GPIO / Analog','color':col,'description':'Data signal'},
        ]

    # ── 10. SAMPLE CODE ──
    sensor_names = [s['name'] for s in sensors]
    includes = ['#include <Wire.h>']
    if any('DHT' in s for s in sensor_names): includes.append('#include <DHT.h>')
    if any('MPU6050' in s for s in sensor_names): includes.append('#include <MPU6050.h>')
    if any('MAX30102' in s for s in sensor_names): includes.append('#include <MAX30105.h>')
    if any('OLED' in s or 'SSD1306' in s for s in sensor_names+[d['name'] for d in display]): includes.append('#include <Adafruit_SSD1306.h>')
    if any('GPS' in s for s in sensor_names): includes.append('#include <TinyGPSPlus.h>')
    if any('RC522' in s or 'RFID' in s for s in sensor_names): includes.extend(['#include <SPI.h>','#include <MFRC522.h>'])
    if any('BME280' in s for s in sensor_names): includes.append('#include <Adafruit_BME280.h>')
    if any('BNO055' in s for s in sensor_names): includes.append('#include <Adafruit_BNO055.h>')
    if any('SIM800' in s or 'GSM' in s for s in sensor_names): includes.append('#include <SoftwareSerial.h>')

    includes_block = chr(10).join(includes)
    voltage_note = '3.3V' if mcu_platform in ['ESP32','ESP8266','Raspberry Pi'] else '5V'

    code = includes_block + '''

// ============================================================
//  ProjectForge AI - Generated Firmware
//  Project: ''' + project_name + '''
//  Platform: ''' + mcu_platform + '''
//  Voltage: ''' + voltage_note + ''' logic
// ============================================================

// ---- Pin Definitions (adjust to your wiring) ----
#define SENSOR_ANALOG   A0   // Primary analog sensor
#define SENSOR_DIGITAL  2    // Digital sensor input
#define OUTPUT_PIN      8    // Relay / LED / Buzzer
#define PWM_PIN         9    // PWM-capable output pin
#define TRIG_PIN        6    // Ultrasonic TRIG
#define ECHO_PIN        7    // Ultrasonic ECHO

// ---- Thresholds (calibrate for your environment) ----
#define ALERT_THRESHOLD  500
#define SAFE_THRESHOLD   300
#define READ_INTERVAL    5000

unsigned long lastRead = 0;
bool alertActive = false;

void setup() {
  Serial.begin(115200);
  Wire.begin();
  pinMode(SENSOR_DIGITAL, INPUT);
  pinMode(OUTPUT_PIN, OUTPUT);
  pinMode(PWM_PIN, OUTPUT);
  digitalWrite(OUTPUT_PIN, LOW);
  // TODO: Initialize your specific sensors here
  Serial.println("ProjectForge AI - ''' + project_name + '''");
  Serial.println("System Ready!");
}

void loop() {
  if (millis() - lastRead >= READ_INTERVAL) {
    lastRead = millis();
    int val = analogRead(SENSOR_ANALOG);
    bool sig = digitalRead(SENSOR_DIGITAL);
    Serial.print("[READ] Analog:"); Serial.print(val);
    Serial.print(" Digital:"); Serial.println(sig);
    if (val > ALERT_THRESHOLD && !alertActive) {
      alertActive = true;
      digitalWrite(OUTPUT_PIN, HIGH);
      Serial.println("[ALERT] Threshold exceeded!");
    } else if (val < SAFE_THRESHOLD && alertActive) {
      alertActive = false;
      digitalWrite(OUTPUT_PIN, LOW);
      Serial.println("[SAFE] Back to normal.");
    }
  }
}

float measureDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long dur = pulseIn(ECHO_PIN, HIGH, 25000);
  return dur * 0.034 / 2.0;
}'''

    # ── 11. LIBRARIES ──
    libs = ['Arduino IDE 2.x or VS Code + PlatformIO']
    if any('DHT' in s for s in sensor_names): libs.append('DHT Sensor Library by Adafruit')
    if any('OLED' in s or 'SSD1306' in s for s in sensor_names+[d['name'] for d in display]): libs.append('Adafruit SSD1306 + GFX Libraries')
    if any('MAX30102' in s for s in sensor_names): libs.append('SparkFun MAX3010x Library')
    if any('MPU6050' in s for s in sensor_names): libs.append('MPU6050 Library by Electronic Cats')
    if any('GPS' in s for s in sensor_names): libs.append('TinyGPS++ Library by Mikal Hart')
    if any('RC522' in s or 'RFID' in s for s in sensor_names): libs.append('MFRC522 Library by miguelbalboa')
    if any('BME280' in s for s in sensor_names): libs.append('Adafruit BME280 Library')
    if any('BNO055' in s for s in sensor_names): libs.append('Adafruit BNO055 Library')
    libs.append('Optional: Blynk IoT or MQTT for cloud dashboard')

    # ── 12. STEPS ──
    steps = [
        {'step':1,'title':'Component Sourcing and Verification',
         'description':'Order and test each of the '+str(len(all_components))+' components individually before full assembly.',
         'time_est':'30 mins','completed':False},
        {'step':2,'title':'Arduino IDE Setup and Library Installation',
         'description':'Install Arduino IDE 2.x. Add '+mcu_platform+' board package. Install all required sensor libraries via Library Manager.',
         'time_est':'20 mins','completed':False},
        {'step':3,'title':'Breadboard Wiring — Power Rails First',
         'description':'Set up 3.3V and 5V power rails. Connect MCU first. Verify voltages with multimeter before connecting sensors.',
         'time_est':'30 mins','completed':False},
        {'step':4,'title':'Connect and Test Sensors One by One',
         'description':'Wire each sensor individually and flash a test sketch to verify readings before combining them.',
         'time_est':'45 mins','completed':False},
        {'step':5,'title':'Wire Outputs and Actuators',
         'description':'Connect display, relay, motor driver, or other outputs. Test each independently before full integration.',
         'time_est':'30 mins','completed':False},
        {'step':6,'title':'Flash Integrated Firmware',
         'description':'Upload the complete firmware. Open Serial Monitor at 115200 baud. Verify all sensor readings and output responses.',
         'time_est':'60 mins','completed':False},
        {'step':7,'title':'Calibrate Thresholds and Fine-tune Logic',
         'description':'Test real-world scenarios. Adjust ALERT_THRESHOLD, timing constants, and automation conditions.',
         'time_est':'45 mins','completed':False},
        {'step':8,'title':'Enclosure and Documentation',
         'description':'Mount in a project box. Label connectors. Write a README with the pin map and threshold values.',
         'time_est':'60 mins','completed':False},
    ]

    # ── 13. RETURN ──
    return {
        'id': 'dynamic',
        'project_name': project_name,
        'domain': domain,
        'difficulty': difficulty,
        'platform': mcu_platform,
        'estimated_cost': 'Rs.'+format(total_cost,',')+' (~$'+str(total_cost//83)+')',
        'estimated_cost_value': total_cost,
        'feasibility_score': min(98, 80 + len(sensors)*3),
        'build_time_hours': '4 - 10 Hours',
        'overview': {
            'objective': 'Build an intelligent '+project_name+' that automates sensing, decision-making, and actuation using '+mcu_platform+' with '+str(len(sensors))+' sensor(s).',
            'problem_solved': 'Manual monitoring of this system is inefficient and error-prone. Smart automation provides real-time alerts, logging, and control.',
            'target_users': 'Students, engineering teams, hackathon participants, makers, researchers, and innovators.',
            'how_it_works': 'The '+mcu.split('(')[0].strip()+' reads data from connected sensors and executes threshold-based logic to trigger outputs and send optional cloud alerts.'
        },
        'requirements': {
            'hardware': [c['component'] for c in all_components],
            'software': libs,
            'functional': [
                'Continuously sample '+str(len(sensors))+' sensor(s) every 5-10 seconds',
                'Apply configurable threshold logic to trigger automated outputs',
                'Display real-time readings on local '+display[0]['name'].split('(')[0].strip() if display else 'display',
                'Log all sensor readings with timestamps to Serial or SD card',
                'Send optional cloud push notifications when thresholds are exceeded',
            ],
            'non_functional': [
                'Fail-safe: All outputs default to OFF state on power-up',
                'Watchdog timer: MCU auto-resets if firmware hangs for more than 8 seconds',
                'Modular code: each sensor and output in its own dedicated function',
                'Power efficiency: use deep sleep between readings for battery-powered builds',
            ]
        },
        'components': all_components,
        'budget_analysis': {
            'total_cost': 'Rs.'+format(total_cost,','),
            'status': 'Within Budget' if total_cost <= budget else 'Exceeds budget by Rs.'+format(total_cost-budget,','),
            'cost_saving_tips': [
                'Replace '+mcu.split('(')[0].strip()+' with Arduino Nano (Rs.220) if Wi-Fi is not required.',
                'Source components from local electronics markets (20-30% cheaper than online retail).',
                'Use OLED display instead of TFT to save Rs.170 while maintaining a great UI.',
                'Combine sensor modules that share an I2C bus to save power and GPIO pins.',
            ]
        },
        'circuit_guidance': {
            'microcontroller': mcu,
            'connections': connections[:18],
            'visual_nodes': visual_nodes[:8],
            'notes': 'Always verify voltage compatibility: '+mcu_platform+' GPIO runs at '+('3.3V' if mcu_platform in ['ESP32','ESP8266','Raspberry Pi'] else '5V')+'. Use logic-level shifters for incompatible sensors.'
        },
        'implementation_steps': steps,
        'sample_code': {
            'language': code_lang,
            'filename': 'project_'+('_'.join(idea_text.lower().split()[:3]))+'.'+code_ext,
            'code': code
        },
        'market_analysis': {
            'existing_projects': [
                'Commercial off-the-shelf solutions (expensive, not customisable)',
                'Basic Arduino projects on Instructables (limited scope, no cloud)',
                'Open-source alternatives (missing complete BOM and documentation)',
            ],
            'market_gaps': [
                'Most DIY solutions lack reliable fail-safe mechanisms and watchdog timers',
                'No intelligent multi-sensor correlation for smarter decisions',
                'Missing offline-first design — cloud dependency causes failures during outages',
            ],
            'innovation_opportunities': [
                'Deploy a TinyML model on '+mcu_platform+' for predictive alerts before threshold is reached',
                'Add LoRa mesh networking for multi-node wide-area sensor coverage',
                'Build a React Native companion app with real-time charts and push notifications',
                'Integrate voice assistant using INMP441 mic for hands-free control',
            ]
        }
    }

def generate_blueprint(idea, domain="IoT", budget=2000, difficulty="Beginner", platform="Arduino Uno"):
    """Main entry point: generate a complete project blueprint."""
    preset = find_best_preset(idea, domain, platform)
    if preset:
        blueprint = dict(preset)
        blueprint["generated_by"] = "demo_engine_preset"
        return {"success": True, "blueprint": blueprint, "mode": "demo"}
    else:
        blueprint = synthesize_dynamic(idea, domain, budget, difficulty, platform)
        blueprint["generated_by"] = "demo_engine_dynamic"
        return {"success": True, "blueprint": blueprint, "mode": "demo"}
