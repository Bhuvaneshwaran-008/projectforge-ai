"""
AI Engine for ProjectForge AI.
Calls Gemini API when available, falls back to demo_engine otherwise.
"""
import os
import json
import requests
from dotenv import load_dotenv

# Inject Windows root certificate store for TLS proxy compatibility
try:
    import truststore
    truststore.inject_into_ssl()
except Exception:
    pass

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(PROJECT_DIR, ".env"))

from services.demo_engine import generate_blueprint as demo_generate
from services.circuit_engine import validate_and_enrich_circuit

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
GEMINI_AVAILABLE = bool(GEMINI_API_KEY and GEMINI_API_KEY != "your_gemini_api_key_here")

SYSTEM_PROMPT = """You are ProjectForge AI - an expert engineering project planner.
Given a project idea, generate a COMPLETE build-ready blueprint as valid JSON.
Always output ONLY a valid JSON object (no markdown code blocks, no explanation text outside JSON) with these exact keys:
{
  "project_name": "string",
  "domain": "string",
  "difficulty": "Beginner|Intermediate|Advanced",
  "platform": "string",
  "estimated_cost": "string (e.g. Rs.1500 / ~$18)",
  "estimated_cost_value": integer,
  "feasibility_score": integer (0-100),
  "build_time_hours": "string",
  "overview": {
    "objective": "string",
    "problem_solved": "string",
    "target_users": "string",
    "how_it_works": "string"
  },
  "requirements": {
    "hardware": ["list of hardware components"],
    "software": ["list of software tools and libraries"],
    "functional": ["list of functional requirements"],
    "non_functional": ["list of non-functional requirements"]
  },
  "components": [
    {
      "component": "name",
      "quantity": 1,
      "purpose": "what it does",
      "estimated_cost": "Rs.XXX",
      "cost_num": integer,
      "alternative": "alt option (Rs.XXX)"
    }
  ],
  "budget_analysis": {
    "total_cost": "Rs.XXXX",
    "status": "Within Budget / Over Budget",
    "cost_saving_tips": ["tip1", "tip2", "tip3"]
  },
  "circuit_guidance": {
    "microcontroller": "name",
    "connections": [
      {"source": "component", "pin": "pin_name", "target": "MCU", "target_pin": "GPIO_X", "color": "#hex", "description": "what it does"}
    ],
    "visual_nodes": [
      {"id": "mcu", "name": "MCU name", "type": "mcu", "x": 270, "y": 150, "pins": ["pin1", "pin2"]},
      {"id": "sensor_1", "name": "Sensor Name", "type": "sensor", "x": 40, "y": 80, "pins": ["VCC", "GND", "DATA"]}
    ],
    "notes": "Important wiring notes"
  },
  "implementation_steps": [
    {"step": 1, "title": "Step Title", "description": "What to do", "time_est": "30 mins", "completed": false}
  ],
  "sample_code": {
    "language": "C++ (Arduino)",
    "filename": "project.ino",
    "code": "// Full commented Arduino code here"
  },
  "market_analysis": {
    "existing_projects": ["existing project 1", "existing project 2"],
    "market_gaps": ["gap 1", "gap 2"],
    "innovation_opportunities": ["opportunity 1", "opportunity 2"]
  }
}"""


def analyze_with_gemini(idea, domain, budget, difficulty, platform):
    """Call Gemini REST API (gemini-3.6-flash) and parse the JSON response."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key={GEMINI_API_KEY}"
    
    prompt = f"""Project Idea: {idea}
Domain: {domain}
Budget: Rs.{budget}
Difficulty: {difficulty}
Target Platform: {platform}

Generate a COMPLETE build-ready engineering project blueprint conforming to the JSON schema."""

    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [{"text": prompt}]
            }
        ],
        "system_instruction": {
            "parts": [{"text": SYSTEM_PROMPT}]
        },
        "generationConfig": {
            "temperature": 0.7,
            "maxOutputTokens": 8192,
            "responseMimeType": "application/json"
        }
    }

    response = requests.post(url, json=payload, timeout=45)
    
    if response.status_code != 200:
        raise RuntimeError(f"Gemini API returned status {response.status_code}: {response.text[:200]}")

    data = response.json()
    raw = data["candidates"][0]["content"]["parts"][0]["text"].strip()

    # Strip markdown code fences if present
    if raw.startswith("```"):
        raw = raw.split("```", 2)[1]
        if raw.startswith("json"):
            raw = raw[4:]
        raw = raw.rsplit("```", 1)[0]

    blueprint = json.loads(raw.strip())
    blueprint["generated_by"] = "gemini_api"
    blueprint["circuit_guidance"] = validate_and_enrich_circuit(blueprint.get("circuit_guidance"), blueprint.get("components"), platform)
    return {"success": True, "blueprint": blueprint, "mode": "ai"}


def generate_project_blueprint(idea, domain="IoT", budget=2000, difficulty="Beginner", platform="Arduino Uno"):
    """Main entry: try Gemini API, fall back to demo engine."""
    if GEMINI_AVAILABLE:
        try:
            return analyze_with_gemini(idea, domain, budget, difficulty, platform)
        except Exception as e:
            print(f"[AI Engine] Gemini failed: {e} - falling back to demo engine")

    res = demo_generate(idea, domain, budget, difficulty, platform)
    if res.get("blueprint"):
        res["blueprint"]["circuit_guidance"] = validate_and_enrich_circuit(res["blueprint"].get("circuit_guidance"), res["blueprint"].get("components"), platform)
    return res
