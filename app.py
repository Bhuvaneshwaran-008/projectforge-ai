"""
ProjectForge AI - Flask Web Application (v2.0 Clean Modular Architecture)
"From Idea to Build-Ready Project"
Includes Blueprint Generator, Component Marketplace, Nearby Physical Stores, and Hackathons Discovery.
"""
import os
import sys
import json
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

load_dotenv()

from flask import Flask, render_template, request, jsonify
from services.ai_engine import generate_project_blueprint, GEMINI_AVAILABLE
from services.demo_engine import PRESETS
from services.marketplace_service import search_components, calculate_bom_pricing, get_all_components
from services.store_service import search_stores, compare_online_vs_offline, seller_update_inventory, get_all_stores
from services.event_service import search_events, get_ai_recommendations

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "projectforge-ai-production-secret-key-2024")


# ── Page Routes ──────────────────────────────────────────────────────────────

@app.route("/")
def index():
    return render_template(
        "index.html",
        gemini_available=GEMINI_AVAILABLE,
        presets=list(PRESETS.keys())
    )


@app.route("/marketplace")
def page_marketplace():
    return render_template("marketplace.html", gemini_available=GEMINI_AVAILABLE)


@app.route("/stores")
def page_stores():
    return render_template("stores.html", gemini_available=GEMINI_AVAILABLE)


@app.route("/events")
def page_events():
    return render_template("events.html", gemini_available=GEMINI_AVAILABLE)


@app.route("/seller")
def page_seller():
    return render_template("seller.html", gemini_available=GEMINI_AVAILABLE)


# ── Blueprint Generation API ─────────────────────────────────────────────────

@app.route("/api/analyze", methods=["POST"])
def api_analyze():
    data = request.get_json(silent=True) or {}
    idea = data.get("idea", "").strip()
    domain = data.get("domain", "IoT")
    budget = int(data.get("budget", 2000))
    difficulty = data.get("difficulty", "Beginner")
    platform = data.get("platform", "Arduino Uno")

    if not idea:
        return jsonify({"success": False, "error": "Please provide a project idea."}), 400

    try:
        result = generate_project_blueprint(idea, domain, budget, difficulty, platform)
        return jsonify(result)
    except Exception as e:
        from services.demo_engine import generate_blueprint as demo_generate
        fallback_result = demo_generate(idea, domain, budget, difficulty, platform)
        return jsonify(fallback_result)


@app.route("/api/presets", methods=["GET"])
def api_presets():
    preset_list = []
    for key, p in PRESETS.items():
        preset_list.append({
            "id": key,
            "name": p.get("project_name", key),
            "domain": p.get("domain", "IoT"),
            "difficulty": p.get("difficulty", "Beginner"),
            "cost": p.get("estimated_cost", "N/A"),
            "platform": p.get("platform", "Arduino"),
            "build_time": p.get("build_time_hours", "4-6 hrs")
        })
    return jsonify({"presets": preset_list})


@app.route("/api/export/markdown", methods=["POST"])
def api_export_markdown():
    data = request.get_json(silent=True) or {}
    bp = data.get("blueprint", {})
    if not bp:
        return jsonify({"success": False, "error": "No blueprint data to export."}), 400

    md = build_markdown(bp)
    return jsonify({"success": True, "markdown": md, "filename": "projectforge_blueprint.md"})


# ── Marketplace API ──────────────────────────────────────────────────────────

@app.route("/api/marketplace/components", methods=["GET", "POST"])
def api_marketplace_components():
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        query = data.get("query", "")
        category = data.get("category", "All")
    else:
        query = request.args.get("query", "")
        category = request.args.get("category", "All")

    results = search_components(query, category)
    return jsonify({"success": True, "total": len(results), "components": results})


@app.route("/api/marketplace/bom-compare", methods=["POST"])
def api_marketplace_bom_compare():
    data = request.get_json(silent=True) or {}
    bom = data.get("bom", [])
    if not bom:
        return jsonify({"success": False, "error": "No BOM components provided."}), 400

    pricing_data = calculate_bom_pricing(bom)
    return jsonify(pricing_data)


# ── Nearby Stores & Seller API ───────────────────────────────────────────────

@app.route("/api/stores/search", methods=["GET", "POST"])
def api_stores_search():
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        city = data.get("city", "")
        area = data.get("area", "")
        pincode = data.get("pincode", "")
        component = data.get("component", "")
    else:
        city = request.args.get("city", "")
        area = request.args.get("area", "")
        pincode = request.args.get("pincode", "")
        component = request.args.get("component", "")

    stores = search_stores(city, area, pincode, component)
    return jsonify({"success": True, "total": len(stores), "stores": stores})


@app.route("/api/stores/compare", methods=["POST"])
def api_stores_compare():
    data = request.get_json(silent=True) or {}
    component = data.get("component", "ESP32")
    comparison = compare_online_vs_offline(component)
    return jsonify(comparison)


@app.route("/api/stores/seller/inventory", methods=["GET", "POST"])
def api_seller_inventory():
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        store_id = data.get("store_id", "store-blr-01")
        component_id = data.get("component_id") or data.get("component_name")
        price = data.get("price")
        stock = data.get("stock", 10)
        status = data.get("status", "In Stock")

        if not component_id or price is None:
            return jsonify({"success": False, "error": "Component name and price are required."}), 400

        res = seller_update_inventory(store_id, component_id, price, stock, status)
        return jsonify(res)
    else:
        stores = get_all_stores()
        return jsonify({"success": True, "stores": stores})


# ── Hackathons & Events API ──────────────────────────────────────────────────

@app.route("/api/events", methods=["GET"])
def api_events():
    domain = request.args.get("domain", "All")
    mode = request.args.get("mode", "All")
    query = request.args.get("query", "")
    events = search_events(domain, mode, query)
    return jsonify({"success": True, "total": len(events), "events": events})


@app.route("/api/events/recommend", methods=["POST"])
def api_events_recommend():
    data = request.get_json(silent=True) or {}
    title = data.get("project_title", "IoT Smart System")
    domain = data.get("domain", "IoT")
    tech_stack = data.get("platform", "ESP32")
    recommendations = get_ai_recommendations(title, domain, tech_stack)
    return jsonify({"success": True, "recommendations": recommendations})


# ── Health Route ─────────────────────────────────────────────────────────────

@app.route("/api/health")
def api_health():
    return jsonify({
        "status": "ok",
        "gemini_available": GEMINI_AVAILABLE,
        "presets_loaded": len(PRESETS),
        "marketplace_items": len(get_all_components()),
        "registered_stores": len(get_all_stores()),
        "active_events": len(search_events()),
        "version": "2.0.0"
    })


def build_markdown(bp):
    lines = [
        f"# {bp.get('project_name', 'Project Blueprint')}",
        "> *Generated by ProjectForge AI | From Idea to Build-Ready Project*",
        "",
        "---",
        "",
        "## Overview",
        f"**Objective:** {bp.get('overview', {}).get('objective', '')}",
        f"**Problem Solved:** {bp.get('overview', {}).get('problem_solved', '')}",
        f"**Target Users:** {bp.get('overview', {}).get('target_users', '')}",
        f"**How It Works:** {bp.get('overview', {}).get('how_it_works', '')}",
        "",
        "---",
        "",
        "## Project Specs",
        "| Property | Value |",
        "|---|---|",
        f"| Domain | {bp.get('domain', '')} |",
        f"| Platform | {bp.get('platform', '')} |",
        f"| Difficulty | {bp.get('difficulty', '')} |",
        f"| Estimated Cost | {bp.get('estimated_cost', '')} |",
        f"| Build Time | {bp.get('build_time_hours', '')} |",
        f"| Feasibility Score | {bp.get('feasibility_score', '')}% |",
        "",
        "---",
        "",
        "## Bill of Materials (BOM)",
        "| Component | Qty | Purpose | Est. Cost | Alternative |",
        "|---|---|---|---|---|",
    ]

    for c in bp.get("components", []):
        lines.append(
            f"| {c.get('component', '')} | {c.get('quantity', 1)} | {c.get('purpose', '')} | {c.get('estimated_cost', '')} | {c.get('alternative', '')} |"
        )

    lines += [
        "",
        f"**Total Cost:** {bp.get('budget_analysis', {}).get('total_cost', '')}",
        "",
        "---",
        "",
        "## Circuit Guidance",
        f"**Microcontroller:** {bp.get('circuit_guidance', {}).get('microcontroller', '')}",
        "",
        "### Pin Connections",
        "| Source | Pin | Target | Target Pin | Description |",
        "|---|---|---|---|---|",
    ]

    for conn in bp.get("circuit_guidance", {}).get("connections", []):
        lines.append(
            f"| {conn.get('source', '')} | {conn.get('pin', '')} | {conn.get('target', '')} | {conn.get('target_pin', '')} | {conn.get('description', '')} |"
        )

    lines += [
        "",
        f"> **Note:** {bp.get('circuit_guidance', {}).get('notes', '')}",
        "",
        "---",
        "",
        "## Implementation Checklist",
    ]

    for step in bp.get("implementation_steps", []):
        lines.append(f"- [ ] **Step {step.get('step', '')}:** {step.get('title', '')} *(~{step.get('time_est', '')})*")
        lines.append(f"  {step.get('description', '')}")

    sc = bp.get("sample_code", {})
    if sc.get("code"):
        lines += [
            "",
            "---",
            "",
            f"## Sample Code (`{sc.get('filename', 'project.ino')}`)",
            "",
            f"```{sc.get('language', 'cpp').lower().replace(' ', '').replace('(arduino)', '')}",
            sc.get("code", ""),
            "```",
        ]

    ma = bp.get("market_analysis", {})
    if ma:
        lines += [
            "",
            "---",
            "",
            "## Market Gap Analysis",
            "### Existing Solutions",
        ]
        for item in ma.get("existing_projects", []):
            lines.append(f"- {item}")
        lines += ["", "### Market Gaps"]
        for gap in ma.get("market_gaps", []):
            lines.append(f"- {gap}")
        lines += ["", "### Innovation Opportunities"]
        for opp in ma.get("innovation_opportunities", []):
            lines.append(f"- {opp}")

    lines += ["", "---", "", "*Generated by ProjectForge AI - From Idea to Build-Ready Project*"]

    return "\n".join(lines)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_ENV") == "development" or os.environ.get("FLASK_DEBUG") == "1"
    print("=" * 60)
    print("  ProjectForge AI - Starting Server (v2.0)")
    print(f"  Gemini API: {'ENABLED' if GEMINI_AVAILABLE else 'DEMO MODE (no API key)'}")
    print(f"  Presets: {len(PRESETS)} | Marketplace: {len(get_all_components())} | Stores: {len(get_all_stores())} | Events: {len(search_events())}")
    print(f"  Port: {port} | Debug: {debug}")
    print("=" * 60)
    app.run(host="0.0.0.0", port=port, debug=debug)
