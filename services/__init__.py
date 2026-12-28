"""
ProjectForge AI - Services Package
"""
from .ai_engine import generate_project_blueprint, GEMINI_AVAILABLE
from .demo_engine import PRESETS, generate_blueprint
from .component_db import COMPONENT_CATALOG
from .marketplace_service import search_components, calculate_bom_pricing, get_all_components
from .store_service import search_stores, compare_online_vs_offline, seller_update_inventory, get_all_stores
from .event_service import search_events, get_ai_recommendations

__all__ = [
    "generate_project_blueprint",
    "GEMINI_AVAILABLE",
    "PRESETS",
    "generate_blueprint",
    "COMPONENT_CATALOG",
    "search_components",
    "calculate_bom_pricing",
    "get_all_components",
    "search_stores",
    "compare_online_vs_offline",
    "seller_update_inventory",
    "get_all_stores",
    "search_events",
    "get_ai_recommendations"
]
