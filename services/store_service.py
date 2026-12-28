"""
Store Service for ProjectForge AI
Handles nearby physical retail electronics stores, online vs offline price comparison,
and store owner inventory management.
"""
import os
import json

DATA_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "sample_stores.json")


def _load_stores():
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return []


def _save_stores(stores):
    try:
        with open(DATA_FILE, "w", encoding="utf-8") as f:
            json.dump(stores, f, indent=2)
        return True
    except Exception:
        return False


def get_all_stores():
    return _load_stores()


def search_stores(city=None, area=None, pincode=None, component_query=None):
    stores = _load_stores()
    results = []

    city = (city or "").strip().lower()
    area = (area or "").strip().lower()
    pincode = (pincode or "").strip()
    component_query = (component_query or "").strip().lower()

    for s in stores:
        # City filter
        if city and city != "all" and city not in s.get("city", "").lower():
            continue

        # Area / Pincode filter
        if pincode and pincode not in s.get("pincode", ""):
            continue
        if area and area not in s.get("area", "").lower() and area not in s.get("address", "").lower():
            continue

        # Component in-stock filter
        if component_query:
            has_item = any(component_query in item.get("component_name", "").lower() or
                           component_query in item.get("component_id", "").lower()
                           for item in s.get("inventory", []))
            if not has_item:
                continue

        results.append(s)

    return results


def compare_online_vs_offline(component_id_or_name):
    """
    Compares the lowest online price with all nearby physical offline stores.
    Returns comparison cards with best price highlight.
    """
    from services.marketplace_service import search_components, find_matching_component

    # 1. Get online best price
    online_item = find_matching_component(component_id_or_name)
    online_price = None
    online_seller = "Online"
    online_url = None

    if online_item:
        stores = online_item.get("stores", [])
        if stores:
            best_online = min(stores, key=lambda s: s.get("price", 999999))
            online_price = best_online.get("price")
            online_seller = best_online.get("seller")
            online_url = best_online.get("url")

    # 2. Get offline stores with this component
    all_stores = _load_stores()
    offline_offers = []
    c_query = (component_id_or_name or "").lower()

    for store in all_stores:
        for inv in store.get("inventory", []):
            inv_name = inv.get("component_name", "").lower()
            inv_id = inv.get("component_id", "").lower()
            if c_query in inv_name or c_query in inv_id or (online_item and online_item.get("id") == inv_id):
                offline_offers.append({
                    "store_id": store.get("id"),
                    "store_name": store.get("store_name"),
                    "city": store.get("city"),
                    "area": store.get("area"),
                    "distance_km": store.get("distance_km"),
                    "phone": store.get("phone"),
                    "rating": store.get("rating"),
                    "price": inv.get("price"),
                    "stock": inv.get("stock"),
                    "status": inv.get("status"),
                    "last_updated": store.get("last_updated")
                })

    # Sort offline offers by lowest price
    offline_offers.sort(key=lambda x: x.get("price", 999999))

    # Determine overall Best Deal
    best_overall_price = online_price if online_price else 999999
    best_type = "online"
    best_source = online_seller

    if offline_offers and offline_offers[0]["price"] < best_overall_price:
        best_overall_price = offline_offers[0]["price"]
        best_type = "offline"
        best_source = offline_offers[0]["store_name"]

    savings_amount = 0
    if online_price and offline_offers:
        savings_amount = abs(online_price - offline_offers[0]["price"])

    return {
        "success": True,
        "component_query": component_id_or_name,
        "matched_component": online_item.get("name") if online_item else component_id_or_name,
        "online_deal": {
            "seller": online_seller,
            "price": online_price,
            "url": online_url
        },
        "offline_offers": offline_offers,
        "best_deal": {
            "type": best_type,
            "source": best_source,
            "price": best_overall_price,
            "savings": savings_amount
        }
    }


def seller_update_inventory(store_id, component_id, price, stock, status="In Stock"):
    stores = _load_stores()
    updated = False

    for s in stores:
        if s.get("id") == store_id:
            for item in s.get("inventory", []):
                if item.get("component_id") == component_id or item.get("component_name") == component_id:
                    item["price"] = int(price)
                    item["stock"] = int(stock)
                    item["status"] = status
                    import datetime
                    s["last_updated"] = "Just now"
                    updated = True
                    break

            if not updated:
                # Add as new item
                s.setdefault("inventory", []).append({
                    "component_id": component_id.lower().replace(" ", "-"),
                    "component_name": component_id,
                    "price": int(price),
                    "stock": int(stock),
                    "status": status
                })
                s["last_updated"] = "Just now"
                updated = True
            break

    if updated:
        _save_stores(stores)
        return {"success": True, "message": "Inventory updated successfully."}
    return {"success": False, "error": f"Store '{store_id}' not found."}


def seller_add_store(store_data):
    stores = _load_stores()
    new_id = f"store-{len(stores) + 1:02d}"
    store_data["id"] = new_id
    store_data.setdefault("rating", 5.0)
    store_data.setdefault("review_count", 1)
    store_data.setdefault("last_updated", "Just now")
    store_data.setdefault("inventory", [])
    stores.append(store_data)
    _save_stores(stores)
    return {"success": True, "store": store_data}
