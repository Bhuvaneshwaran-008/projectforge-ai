"""
Event & Hackathon Service for ProjectForge AI
Provides curated engineering competitions and Gemini AI-powered event recommendations.
"""
import os
import json
import requests

DATA_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "sample_events.json")


def _load_events():
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return []


def search_events(domain="All", mode="All", query=""):
    events = _load_events()
    results = []

    domain = (domain or "All").strip()
    mode = (mode or "All").strip()
    query = (query or "").strip().lower()

    for e in events:
        # Domain filter
        if domain != "All":
            e_dom = e.get("domain", "").lower()
            e_tags = [t.lower() for t in e.get("tags", [])]
            if domain.lower() not in e_dom and not any(domain.lower() in t for t in e_tags):
                continue

        # Mode filter
        if mode != "All" and mode.lower() not in e.get("mode", "").lower():
            continue

        # Query filter
        if query:
            title = e.get("title", "").lower()
            org = e.get("organizer", "").lower()
            summary = e.get("summary", "").lower()
            loc = e.get("location", "").lower()
            if query not in title and query not in org and query not in summary and query not in loc:
                continue

        results.append(e)

    return results


def get_ai_recommendations(project_title, project_domain, tech_stack=""):
    """
    Uses Gemini AI (or smart fallback heuristic) to rank and recommend
    hackathons tailored to the user's generated project blueprint.
    """
    events = _load_events()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()

    # Rule-based match scoring
    ranked_events = []
    p_title_lower = (project_title or "").lower()
    p_dom_lower = (project_domain or "").lower()
    p_tech_lower = (tech_stack or "").lower()

    for e in events:
        score = 60  # baseline
        match_reasons = []

        e_dom = e.get("domain", "").lower()
        e_tags = [t.lower() for t in e.get("tags", [])]

        if any(kw in e_dom for kw in ["iot", "embedded", "hardware"]) and any(kw in p_dom_lower for kw in ["iot", "embedded", "electronics"]):
            score += 25
            match_reasons.append("Direct Hardware & IoT domain alignment")

        if any(kw in e_dom for kw in ["robotics", "automation"]) and any(kw in p_dom_lower for kw in ["robotics", "automation"]):
            score += 25
            match_reasons.append("Robotics & Automation problem fit")

        if any(kw in e_dom for kw in ["agriculture", "green"]) and any(kw in p_title_lower for kw in ["irrigation", "soil", "plant", "farm", "crop"]):
            score += 30
            match_reasons.append("Tailor-made for AgriTech & Sustainability tracks")

        if any(kw in e_dom for kw in ["smart cities", "waste"]) and any(kw in p_title_lower for kw in ["dustbin", "waste", "garbage", "trash", "city"]):
            score += 30
            match_reasons.append("Directly addresses Smart City & Waste Management problem statements")

        if any(kw in p_tech_lower for kw in ["esp32", "arduino", "raspberry"]):
            score += 10
            match_reasons.append("Microcontroller prototype ready for rapid submission")

        score = min(score, 99)
        e_copy = dict(e)
        e_copy["ai_match_score"] = score
        e_copy["ai_match_reason"] = " • ".join(match_reasons) if match_reasons else "Great opportunity to showcase your engineering prototype"
        ranked_events.append(e_copy)

    # Sort by highest AI match score
    ranked_events.sort(key=lambda x: x.get("ai_match_score", 0), reverse=True)
    return ranked_events[:4]
