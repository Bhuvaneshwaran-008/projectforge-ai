"""
Component Database for ProjectForge AI
Electronics catalog with realistic costs (INR), pinouts, and alternatives.
"""

COMPONENT_CATALOG = {
    "esp32": {
        "name": "ESP32 DevKit V1 (Wi-Fi + BLE)",
        "category": "Microcontroller",
        "cost_inr": 450,
        "pins": ["3.3V", "GND", "GPIO34", "GPIO35", "GPIO26", "GPIO27",
                 "GPIO21", "GPIO22", "GPIO18", "GPIO19", "GPIO23"],
        "voltage": "3.3V / 5V USB",
        "description": "Dual-core 240 MHz microcontroller with integrated Wi-Fi and Bluetooth BLE 4.2.",
        "alternative": "ESP8266 NodeMCU (Rs.280) or Raspberry Pi Pico W (Rs.450)"
    },
    "arduino_uno": {
        "name": "Arduino Uno R3 (ATmega328P)",
        "category": "Microcontroller",
        "cost_inr": 450,
        "pins": ["5V", "3.3V", "GND", "A0", "A1", "A2", "A3", "A4", "A5",
                 "D2", "D3", "D4", "D5", "D6", "D7", "D8", "D9", "D10", "D11", "D12", "D13"],
        "voltage": "5V",
        "description": "Industry-standard 8-bit beginner friendly microcontroller with 14 digital and 6 analog pins.",
        "alternative": "Arduino Nano (Rs.220) or Arduino Pro Mini (Rs.180)"
    },
    "raspberry_pi_4": {
        "name": "Raspberry Pi 4 Model B (4 GB)",
        "category": "Single Board Computer",
        "cost_inr": 5500,
        "pins": ["3.3V", "5V", "GND", "GPIO2", "GPIO3", "GPIO4",
                 "GPIO14", "GPIO15", "GPIO17", "GPIO27", "GPIO22"],
        "voltage": "5V 3A USB-C",
        "description": "Quad-core 64-bit ARM processor with Linux OS, dual 4K micro-HDMI, and 40-pin GPIO header.",
        "alternative": "Raspberry Pi Zero 2 W (Rs.1800) or Orange Pi Zero (Rs.2200)"
    },
    "arduino_nano": {
        "name": "Arduino Nano V3.0",
        "category": "Microcontroller",
        "cost_inr": 220,
        "pins": ["5V", "3.3V", "GND", "A0", "A1", "A2", "A3", "A4", "A5",
                 "D2", "D3", "D4", "D5", "D6", "D7", "D8", "D9", "D10", "D11", "D12", "D13"],
        "voltage": "5V Mini-USB",
        "description": "Compact breadboard-friendly version of Arduino Uno with ATmega328P microcontroller.",
        "alternative": "STM32 BluePill (Rs.250)"
    },
    "soil_moisture": {
        "name": "Capacitive Soil Moisture Sensor v1.2",
        "category": "Sensor",
        "cost_inr": 120,
        "pins": ["VCC (3.3-5V)", "GND", "AOUT (Analog)"],
        "description": "Corrosion-resistant capacitive probe for measuring soil volumetric water content.",
        "alternative": "Resistive Soil Moisture Sensor (Rs.60 - shorter lifespan)"
    },
    "dht11": {
        "name": "DHT11 Temperature and Humidity Sensor",
        "category": "Sensor",
        "cost_inr": 110,
        "pins": ["VCC (3.3-5V)", "GND", "DATA (Digital One-Wire)"],
        "description": "Basic digital sensor for ambient temperature (0-50 C) and relative humidity (20-90%).",
        "alternative": "DHT22 / AM2302 (Rs.280 - higher precision) or BME280 (Rs.350)"
    },
    "mq2": {
        "name": "MQ-2 Flammable Gas and Smoke Sensor Module",
        "category": "Sensor",
        "cost_inr": 140,
        "pins": ["VCC (5V)", "GND", "AOUT (Analog)", "DOUT (Digital Threshold)"],
        "description": "Metal oxide semiconductor sensor detecting LPG, propane, methane, hydrogen, and smoke.",
        "alternative": "MQ-135 Air Quality Sensor (Rs.150) or MQ-6 Isobutane Sensor (Rs.140)"
    },
    "ultrasonic_hcsr04": {
        "name": "HC-SR04 Ultrasonic Distance Sensor",
        "category": "Sensor",
        "cost_inr": 90,
        "pins": ["VCC (5V)", "GND", "TRIG (Digital Output)", "ECHO (Digital Input)"],
        "description": "Sonar distance ranger measuring 2 cm to 400 cm with 3 mm precision.",
        "alternative": "VL53L0X Time-of-Flight Laser Sensor (Rs.350) or Sharp IR Sensor (Rs.450)"
    },
    "pir_sensor": {
        "name": "HC-SR501 PIR Motion Sensor Module",
        "category": "Sensor",
        "cost_inr": 95,
        "pins": ["VCC (5-12V)", "GND", "OUT (3.3V Digital)"],
        "description": "Passive infrared human presence sensor detecting movement up to 7 metres.",
        "alternative": "RCWL-0516 Microwave Radar Sensor (Rs.80 - sees through walls)"
    },
    "ldr_module": {
        "name": "LDR Light Dependent Resistor Module",
        "category": "Sensor",
        "cost_inr": 50,
        "pins": ["VCC (3.3-5V)", "GND", "DO (Digital)", "AO (Analog)"],
        "description": "Photoresistor module with onboard LM393 comparator for ambient daylight detection.",
        "alternative": "BH1750 Ambient Light Sensor I2C (Rs.180 - lux measurement)"
    },
    "rfid_rc522": {
        "name": "RC522 13.56 MHz RFID Reader + Keycards",
        "category": "Sensor / Module",
        "cost_inr": 180,
        "pins": ["3.3V", "RST", "GND", "MISO", "MOSI", "SCK", "SDA (NSS)"],
        "description": "Contactless smart card reader supporting MIFARE Classic protocol via SPI interface.",
        "alternative": "PN532 NFC Module (Rs.450 - supports NFC mobile phones)"
    },
    "mpu6050": {
        "name": "MPU6050 6-Axis Gyroscope and Accelerometer Module",
        "category": "Sensor",
        "cost_inr": 160,
        "pins": ["VCC (3.3-5V)", "GND", "SCL (I2C)", "SDA (I2C)", "INT"],
        "description": "MEMS motion tracking device with 3-axis gyro, 3-axis accelerometer, and onboard DMP.",
        "alternative": "ADXL345 (Rs.190) or BNO055 9-DOF (Rs.1200)"
    },
    "max30102": {
        "name": "MAX30102 Pulse Oximeter and Heart Rate Sensor",
        "category": "Sensor",
        "cost_inr": 290,
        "pins": ["VIN (3.3-5V)", "GND", "SCL (I2C)", "SDA (I2C)", "INT"],
        "description": "Optical pulse oximeter biosensor with Red and IR LEDs for SpO2 and heart rate monitoring.",
        "alternative": "Pulse Sensor Amped (Rs.180 - analog photoplethysmography)"
    },
    "camera_ov2640": {
        "name": "ESP32-CAM AI-Thinker (OV2640 2 MP + MicroSD)",
        "category": "Camera and MCU",
        "cost_inr": 550,
        "pins": ["5V", "GND", "U0T", "U0R", "GPIO0", "GPIO4 (Flash LED)",
                 "GPIO12", "GPIO13", "GPIO14", "GPIO15"],
        "description": "Small footprint camera module with Wi-Fi/BLE, 2 MP camera, and TF card slot.",
        "alternative": "Raspberry Pi Camera Module V2 (Rs.1450)"
    },
    "relay_5v_1ch": {
        "name": "5V 1-Channel Optocoupler Relay Module",
        "category": "Actuator",
        "cost_inr": 70,
        "pins": ["VCC (5V)", "GND", "IN (Active LOW / HIGH)"],
        "description": "Optoisolated relay switch rated for AC 250V/10A and DC 30V/10A appliances.",
        "alternative": "Solid State Relay SSR-25DA (Rs.280 - silent) or IRF520 MOSFET (Rs.60)"
    },
    "relay_5v_4ch": {
        "name": "5V 4-Channel Relay Board with Optocoupler",
        "category": "Actuator",
        "cost_inr": 220,
        "pins": ["VCC (5V)", "GND", "IN1", "IN2", "IN3", "IN4"],
        "description": "Four-relay control board for multi-appliance home automation switching.",
        "alternative": "Two 2-Channel Relay Modules (Rs.180)"
    },
    "water_pump_mini": {
        "name": "Mini Submersible DC Water Pump (5V-12V) + Tubing",
        "category": "Actuator",
        "cost_inr": 140,
        "pins": ["Positive (+ Red)", "Negative (- Black)"],
        "description": "Brushless DC water pump with 120 L/H flow rate and 1-metre vinyl tube.",
        "alternative": "12V Solenoid Valve (Rs.290)"
    },
    "servo_sg90": {
        "name": "TowerPro SG90 9g Micro Servo Motor",
        "category": "Actuator",
        "cost_inr": 110,
        "pins": ["VCC - Red (5V)", "GND - Brown", "PWM Signal - Orange"],
        "description": "180-degree positional micro servo motor with 1.8 kg-cm torque.",
        "alternative": "MG90S Metal Gear Servo (Rs.190) or MG995 (Rs.350 - heavy duty)"
    },
    "dc_motor_driver_l298n": {
        "name": "L298N Dual H-Bridge Motor Driver Module",
        "category": "Motor Driver",
        "cost_inr": 170,
        "pins": ["12V In", "5V Logic", "GND", "IN1", "IN2", "IN3", "IN4",
                 "ENA (PWM)", "ENB (PWM)", "OUT1", "OUT2", "OUT3", "OUT4"],
        "description": "Drives up to two DC motors or one stepper motor with bi-directional speed control.",
        "alternative": "TB6612FNG Dual Motor Driver (Rs.190 - higher efficiency, less heat)"
    },
    "lcd_16x2_i2c": {
        "name": "16x2 Character LCD with PCF8574 I2C Adapter",
        "category": "Display",
        "cost_inr": 190,
        "pins": ["VCC (5V)", "GND", "SDA (I2C)", "SCL (I2C)"],
        "description": "Liquid crystal display using 2-wire I2C interface, saving microcontroller GPIO pins.",
        "alternative": "0.96 inch I2C OLED SSD1306 (Rs.210 - sharper graphics)"
    },
    "oled_096_i2c": {
        "name": "0.96 inch I2C OLED Display 128x64 (SSD1306)",
        "category": "Display",
        "cost_inr": 210,
        "pins": ["VCC (3.3-5V)", "GND", "SCL (I2C)", "SDA (I2C)"],
        "description": "Monochrome high-contrast OLED for rendering text, icons, and real-time telemetry graphs.",
        "alternative": "16x2 I2C LCD (Rs.190) or TFT ST7735 1.8 inch (Rs.380)"
    },
    "buzzer_active": {
        "name": "Active 5V Buzzer Module",
        "category": "Output",
        "cost_inr": 40,
        "pins": ["VCC (5V)", "GND", "I/O (Digital Signal)"],
        "description": "Piezo sound generator producing a distinct 2.5 kHz audible alert when triggered.",
        "alternative": "Passive Piezo Buzzer (Rs.35 - frequency-modulated musical tones)"
    },
    "breadboard_wires": {
        "name": "830-Point Solderless Breadboard + 65 pc Jumper Wires",
        "category": "Prototyping",
        "cost_inr": 160,
        "pins": ["Tie-points 830", "Male-to-Male", "Male-to-Female"],
        "description": "Essential reusable prototyping board with multi-coloured Dupont connecting wires.",
        "alternative": "Custom PCB Prototype / Stripboard (Rs.120)"
    }
}


def get_components_by_keywords(keywords):
    matched = []
    seen = set()
    for kw in keywords:
        kw_l = kw.lower()
        for key, comp in COMPONENT_CATALOG.items():
            if key not in seen and (
                kw_l in key
                or kw_l in comp["name"].lower()
                or kw_l in comp["category"].lower()
                or kw_l in comp.get("description", "").lower()
            ):
                matched.append({
                    "component": comp["name"],
                    "quantity": 1,
                    "purpose": comp["description"],
                    "estimated_cost": "Rs." + str(comp["cost_inr"]),
                    "cost_num": comp["cost_inr"],
                    "category": comp["category"],
                    "pins": comp.get("pins", []),
                    "alternative": comp.get("alternative", "N/A")
                })
                seen.add(key)
    return matched
