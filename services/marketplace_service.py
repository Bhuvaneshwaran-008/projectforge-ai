"""
Marketplace Service for ProjectForge AI
Handles online component catalog, price comparison across stores, and project BOM matching.
"""
import os
import json
import difflib

DATA_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "sample_components.json")


def _load_catalog():
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return []


def get_all_components():
    return _load_catalog()


def search_components(query="", category="All"):
    catalog = _load_catalog()
    query = (query or "").strip().lower()
    category = (category or "All").strip()

    results = []
    for item in catalog:
        # Category filter
        if category != "All" and item.get("category", "").lower() != category.lower():
            continue

        # Query filter
        if query:
            name = item.get("name", "").lower()
            specs = item.get("specs", "").lower()
            comp = item.get("compatibility", "").lower()
            cat = item.get("category", "").lower()
            if query not in name and query not in specs and query not in comp and query not in cat:
                continue

        # Enrich with best price
        stores = item.get("stores", [])
        best_store = min(stores, key=lambda s: s.get("price", 999999)) if stores else None
        item_copy = dict(item)
        item_copy["best_price"] = best_store.get("price") if best_store else None
        item_copy["best_seller"] = best_store.get("seller") if best_store else None
        results.append(item_copy)

    return results


def find_matching_component(component_name):
    """Fuzzy match a BOM component name to marketplace catalog item."""
    catalog = _load_catalog()
    name_lower = (component_name or "").lower().strip()

    # Exact or substring match
    for item in catalog:
        item_name_lower = item.get("name", "").lower()
        if name_lower in item_name_lower or item_name_lower in name_lower:
            return item

    # Keyword match
    keywords = name_lower.split()
    for item in catalog:
        item_name_lower = item.get("name", "").lower()
        matches = [kw for kw in keywords if len(kw) > 2 and kw in item_name_lower]
        if len(matches) >= 1:
            return item

    return None


def calculate_bom_pricing(bom_components):
    """
    Given a list of project BOM items:
    [{'component': 'ESP32', 'quantity': 1, 'purpose': 'MCU', 'estimated_cost': 'Rs.450'}, ...]
    Returns matched catalog items, store comparisons, and total best online cost.
    """
    matched_items = []
    total_best_cost = 0
    total_items_count = len(bom_components)
    matched_count = 0

    for bom_item in bom_components:
        c_name = bom_item.get("component") or bom_item.get("name") or "Component"
        qty = int(bom_item.get("quantity") or 1)
        purpose = bom_item.get("purpose", "")

        matched_cat = find_matching_component(c_name)

        if matched_cat:
            matched_count += 1
            stores = matched_cat.get("stores", [])
            best_store = min(stores, key=lambda s: s.get("price", 999999)) if stores else None
            unit_price = best_store.get("price", 100) if best_store else 100
            item_total = unit_price * qty
            total_best_cost += item_total

            matched_items.append({
                "component_name": c_name,
                "catalog_id": matched_cat.get("id"),
                "display_name": matched_cat.get("name"),
                "quantity": qty,
                "purpose": purpose,
                "category": matched_cat.get("category"),
                "specs": matched_cat.get("specs"),
                "image_icon": matched_cat.get("image_icon", "cpu"),
                "stores": stores,
                "best_store": best_store.get("seller") if best_store else "Online",
                "unit_price": unit_price,
                "item_total": item_total,
                "is_matched": True
            })
        else:
            # Fallback synthetic store quote for non-catalog components
            # Extract numeric cost if provided in estimated_cost
            raw_cost_str = str(bom_item.get("estimated_cost", "150"))
            import re
            nums = re.findall(r"\d+", raw_cost_str)
            est_num = int(nums[0]) if nums else 150
            item_total = est_num * qty
            total_best_cost += item_total

            matched_items.append({
                "component_name": c_name,
                "catalog_id": "custom",
                "display_name": c_name,
                "quantity": qty,
                "purpose": purpose,
                "category": "Custom/Specialized",
                "specs": f"Project specific hardware: {purpose}",
                "image_icon": "package",
                "stores": [
                    {"seller": "Robu.in", "price": est_num, "stock": "Available on Request", "delivery": "3-5 Days", "url": "https://robu.in/"},
                    {"seller": "QuartzComponents", "price": int(est_num * 0.95), "stock": "In Stock", "delivery": "3-4 Days", "url": "https://quartzcomponents.com/"},
                    {"seller": "ElectronicsComp", "price": int(est_num * 1.05), "stock": "In Stock", "delivery": "2-4 Days", "url": "https://www.electronicscomp.com/"}
                ],
                "best_store": "QuartzComponents",
                "unit_price": int(est_num * 0.95),
                "item_total": int(est_num * 0.95) * qty,
                "is_matched": False
            })

    return {
        "success": True,
        "total_items": total_items_count,
        "matched_items_count": matched_count,
        "total_best_online_cost": total_best_cost,
        "formatted_total_cost": f"Rs.{total_best_cost:,}",
        "components": matched_items
    }
