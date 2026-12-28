"""
ProjectForge AI - Electrical & Circuit Engine (v2.0)
Validates circuit blueprints against the component registry, ensures 100% BOM coverage,
generates non-conflicting pin assignments, and attaches electrical safety directives.
"""
import copy
from services.component_registry import REGISTRY, match_registry_key, synthesize_generic_component

def validate_and_enrich_circuit(circuit_guidance, components, platform):
    """
    Validates, enriches, and structures circuit data into full schematic objects.
    Guarantees 100% representation of every BOM component in the visual diagram.
    """
    cg = copy.deepcopy(circuit_guidance or {})
    mcu_name = cg.get("microcontroller") or platform or "ESP32 DevKit V1"
    is_esp32 = "esp32" in mcu_name.lower()
    
    connections = cg.get("connections") or []
    normalized_connections = []
    
    # 1. Normalize existing connections from AI
    for conn in connections:
        src = conn.get("source", "Peripheral")
        pin = conn.get("pin", "VCC")
        tgt = conn.get("target", mcu_name)
        tgt_pin = conn.get("target_pin", "GPIO")
        desc = conn.get("description", "Interconnect")
        color = conn.get("wire_color") or conn.get("color")

        p_str = (pin + " " + tgt_pin).lower()
        if not color or color.startswith("#"):
            if "vcc" in p_str or "5v" in p_str: color = "#ef4444"
            elif "3.3v" in p_str or "3v3" in p_str: color = "#f97316"
            elif "gnd" in p_str or "ground" in p_str: color = "#475569"
            elif "sda" in p_str or "aout" in p_str: color = "#06b6d4"
            elif "scl" in p_str: color = "#3b82f6"
            elif "trig" in p_str or "data" in p_str: color = "#a855f7"
            elif "pwm" in p_str or "servo" in p_str: color = "#eab308"
            elif "relay" in p_str or "buzzer" in p_str or "sig" in p_str: color = "#10b981"
            else: color = "#06b6d4"

        normalized_connections.append({
            "source": src,
            "pin": pin,
            "target": tgt,
            "target_pin": tgt_pin,
            "wire_color": color,
            "description": desc
        })

    # 2. Complete BOM Coverage Validation: Check every BOM component is represented
    represented_sources = {c["source"].lower() for c in normalized_connections}
    missing_bom_items = []
    
    for idx, c in enumerate(components or []):
        c_name = c.get("component") or c.get("name") or ""
        if not c_name: continue
        c_lower = c_name.lower()
        
        # Skip MCU itself
        if any(m in c_lower for m in ["esp32", "arduino", "raspberry", "mcu", "controller", "microcontroller"]):
            continue
            
        # Check if already in connections
        if not any(c_lower in rep or rep in c_lower for rep in represented_sources):
            missing_bom_items.append((c_name, idx))
            
    # 3. Add missing BOM components (either from registry or generic fallback)
    for c_name, idx in missing_bom_items:
        key = match_registry_key(c_name)
        if key:
            item = REGISTRY[key]
        else:
            item = synthesize_generic_component(c_name, idx)
            
        for p in item["pins"]:
            target_pin = p["target"]
            if not is_esp32 and "GPIO" in target_pin:
                target_pin = target_pin.replace("GPIO 5", "D2").replace("GPIO 18", "D3").replace("GPIO 21", "A4").replace("GPIO 22", "A5").replace("GPIO 13", "D9").replace("GPIO 19", "D8").replace("GPIO 34", "A0")
                
            normalized_connections.append({
                "source": item["name"],
                "pin": p["name"],
                "target": mcu_name if "External" not in target_pin else "External 5V Power Supply",
                "target_pin": target_pin,
                "wire_color": p.get("wire_color", "#06b6d4"),
                "description": p.get("desc", f"Wiring connection for {item['name']}")
            })

    # 4. Generate Safety and Electrical Warnings
    safety_warnings = []
    has_servo = any("servo" in (c.get("source", "") + c.get("pin", "")).lower() for c in normalized_connections) or any("servo" in (c.get("component", "")).lower() for c in (components or []))
    has_relay = any("relay" in (c.get("source", "") + c.get("pin", "")).lower() for c in normalized_connections)
    has_5v_ultrasonic = any("hc-sr04" in (c.get("source", "")).lower() for c in normalized_connections) and is_esp32
    has_gsm = any("gsm" in (c.get("source", "")).lower() or "sim800" in (c.get("source", "")).lower() for c in normalized_connections)
    has_rfid = any("rfid" in (c.get("source", "")).lower() or "rc522" in (c.get("source", "")).lower() for c in normalized_connections)

    safety_warnings.append("Common Ground Requirement: Ensure all sensors, actuators, and external power supplies share a unified common GND rail.")
    
    if has_servo:
        safety_warnings.append("Servo Motor Power Notice: Micro servos (SG90) draw up to 500mA stall current. Power the servo from the 5V rail or dedicated external supply rather than the ESP32 3.3V LDO to prevent brownout resets.")
    
    if has_5v_ultrasonic:
        safety_warnings.append("Voltage Tolerance Advisory: The HC-SR04 ECHO pin outputs a 5V logic signal. On 3.3V ESP32 boards, use a simple voltage divider (1k ohm + 2k ohm resistors) on the ECHO line for optimal GPIO longevity.")

    if has_relay:
        safety_warnings.append("Inductive Load Isolation: Always switch inductive components (motors, solenoids, water pumps) through the isolated relay contacts to suppress flyback voltage spikes.")

    if has_gsm:
        safety_warnings.append("GSM Power Supply Warning: SIM800L modules require a 3.8V-4.2V power supply capable of 2A burst current during transmission. Powering from standard USB ports will cause network resets.")

    if has_rfid:
        safety_warnings.append("RFID Voltage Limit: RC522 RFID reader must strictly be powered by 3.3V. Connecting 5V will permanently damage the MFRC522 IC.")

    cg["microcontroller"] = mcu_name
    cg["connections"] = normalized_connections
    cg["safety_warnings"] = safety_warnings
    cg["notes"] = cg.get("notes") or "Validate all pin connections, logic levels, and polarities before applying power."

    return cg
