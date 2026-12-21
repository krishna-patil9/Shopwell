from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_and_db_health():
    r_home = client.get("/")
    assert r_home.status_code == 200
    assert r_home.json() == {"message": "Welcome to ShopWell API"}

    r_db = client.get("/db-health")
    assert r_db.status_code == 200
    assert r_db.json() == {"database": "connected"}


def test_categories_online_catalog():
    cats = client.get("/api/v1/categories")
    assert cats.status_code == 200
    data = cats.json()
    assert len(data) == 6
    assert sum(c["productCount"] for c in data) == 12


def test_product_search_filters_and_url_lookup():
    res = client.get("/api/v1/products", params={"q": "MacBook Air M3"})
    assert res.status_code == 200
    payload = res.json()
    assert payload["total"] >= 1
    first = payload["items"][0]
    assert first["slug"] == "apple-macbook-air-13-m3-16gb-512gb"
    assert first["lowestOnlinePrice"] == 114900
    assert first["bestMarketplaceName"] == "Amazon.in"
    assert "Amazon.in" in payload["availableMarketplaces"]
    assert len(first["images"]) >= 2

    # Marketplace filter support
    filtered = client.get("/api/v1/products", params={"marketplace": "myntra"})
    assert filtered.status_code == 200
    assert all(
        item["slug"] in ("nothing-ear-a-anc-earbuds", "asics-gel-nimbus-26-running-shoes")
        for item in filtered.json()["items"]
    )

    # URL search support
    url_res = client.get(
        "/api/v1/products",
        params={"q": "https://www.amazon.in/dp/B0DEMO_MBA_M3"},
    )
    assert url_res.status_code == 200
    assert url_res.json()["items"][0]["slug"] == "apple-macbook-air-13-m3-16gb-512gb"


def test_product_detail_images_and_online_offers():
    res = client.get("/api/v1/products/apple-macbook-air-13-m3-16gb-512gb")
    assert res.status_code == 200
    data = res.json()
    assert "physicalOffers" not in data
    assert len(data["images"]) >= 3
    assert any(img["marketplaceId"] is not None for img in data["images"])
    # Neutral sorting by totalPrice ascending for in-stock online offers
    in_stock_prices = [o["totalPrice"] for o in data["onlineOffers"] if o["inStock"]]
    assert in_stock_prices == sorted(in_stock_prices)


def test_copilot_chat_and_extension_match():
    chat = client.post(
        "/api/v1/copilot/chat",
        json={
            "message": "Should I buy MacBook Air M3 right now?",
            "productSlug": "apple-macbook-air-13-m3-16gb-512gb",
        },
    )
    assert chat.status_code == 200
    c_data = chat.json()
    assert len(c_data["activitySteps"]) >= 2
    assert len(c_data["products"]) >= 1
    assert c_data["comparisonRows"][0]["bestMarketplace"] == "Amazon.in"
    assert "MacBook Air" in c_data["reply"]
    assert c_data["confirmationAction"]["type"] == "order_intent"

    ext = client.post(
        "/api/v1/extension/match",
        json={"url": "https://www.flipkart.com/p/demo-sony-xm5", "pageTitle": "Sony WH-1000XM5"},
    )
    assert ext.status_code == 200
    e_data = ext.json()
    assert e_data["matched"] is True
    assert e_data["detectedMarketplace"] == "Flipkart"
    assert e_data["summary"]["slug"] == "sony-wh-1000xm5-wireless-anc-headphones"


def test_watchlist_crud():
    slug = "oneplus-13r-5g-12gb-256gb"
    created = client.post(
        "/api/v1/watchlist",
        json={"slug": slug, "savedPrice": 39999, "targetPrice": 37500, "clientId": "pytest-client"},
    )
    assert created.status_code == 200
    assert created.json()["targetPrice"] == 37500

    listed = client.get("/api/v1/watchlist", params={"client_id": "pytest-client"})
    assert listed.status_code == 200
    assert any(item["slug"] == slug for item in listed.json())

    deleted = client.delete(f"/api/v1/watchlist/{slug}", params={"client_id": "pytest-client"})
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True


def test_hitl_order_intent_workflow():
    draft = client.post(
        "/api/v1/order-intents",
        json={
            "productSlug": "sony-wh-1000xm5-wireless-anc-headphones",
            "quantity": 1,
            "clientId": "pytest-client",
        },
    )
    assert draft.status_code == 200
    intent = draft.json()
    assert intent["status"] == "pending_confirmation"
    assert intent["marketplaceName"] == "Flipkart"

    confirmed = client.post(
        f"/api/v1/order-intents/{intent['id']}/confirm",
        params={"client_id": "pytest-client"},
    )
    assert confirmed.status_code == 200
    assert confirmed.json()["status"] == "confirmed_handoff"
    assert confirmed.json()["confirmedAt"] is not None

    cancelled = client.post(
        f"/api/v1/order-intents/{intent['id']}/cancel",
        params={"client_id": "pytest-client"},
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"


def test_image_provider_status():
    res = client.get("/api/v1/images/providers")
    assert res.status_code == 200
    data = res.json()
    assert data["demo_studio"] is True
    assert "open_icecat" in data
    assert "cloudinary_cdn" in data
    assert data["totalStoredImages"] >= 12

    # SSRF / unsafe loopback rejection check
    unsafe = client.post(
        "/api/v1/products/apple-macbook-air-13-m3-16gb-512gb/images",
        json={
            "imageUrl": "http://127.0.0.1:8000/secret.png",
            "altText": "Unsafe loopback URL",
            "verifyRemote": False,
        },
    )
    assert unsafe.status_code == 422

    # Valid external image URL registration + SHA-256 deduplication check (without remote network call)
    reg = client.post(
        "/api/v1/products/apple-macbook-air-13-m3-16gb-512gb/images",
        json={
            "imageUrl": "https://cdn.example.com/media/macbook-air-m3-angle.webp",
            "altText": "MacBook Air M3 verified external image",
            "sourceType": "brand_media",
            "sourceProvider": "Brand Newsroom",
            "verifyRemote": False,
        },
    )
    assert reg.status_code == 200
    img_data = reg.json()
    assert img_data["imageUrl"] == "https://cdn.example.com/media/macbook-air-m3-angle.webp"
    assert img_data["status"] == "active"

    # Re-registering identical URL deduplicates to the exact same image record ID
    reg2 = client.post(
        "/api/v1/products/apple-macbook-air-13-m3-16gb-512gb/images",
        json={
            "imageUrl": "https://cdn.example.com/media/macbook-air-m3-angle.webp",
            "altText": "MacBook Air M3 verified external image",
            "sourceType": "brand_media",
            "sourceProvider": "Brand Newsroom",
            "verifyRemote": False,
        },
    )
    assert reg2.status_code == 200
    assert reg2.json()["id"] == img_data["id"]

    # Clean up test row
    from app.database.connection import SessionLocal
    from app.models.catalog import ProductImage

    db = SessionLocal()
    row = db.get(ProductImage, img_data["id"])
    if row:
        db.delete(row)
        db.commit()
    db.close()

    health = client.post("/api/v1/images/verify")
    assert health.status_code == 200
    assert health.json()["skippedLocal"] >= 12
