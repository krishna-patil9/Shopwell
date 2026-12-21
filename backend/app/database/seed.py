from datetime import date, datetime, timedelta, timezone
import math

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal
from app.models.catalog import (
    Category,
    OnlineOffer,
    PriceHistoryPoint,
    PriceIntelligenceRecord,
    Product,
    ProductImage,
    WatchlistItem,
)
from app.services.image_acquisition import resolve_product_images

CATEGORIES = [
    ("laptops", "Laptops", "Ultrabooks, creator & coding notebooks across Amazon, Flipkart & Croma"),
    ("smartphones", "Smartphones", "5G flagships & value mid-rangers with festival cycle tracking"),
    ("audio", "Audio & ANC", "Wireless headphones & ANC earbuds compared across marketplaces"),
    ("monitors", "Monitors", "4K USB-C & high-refresh displays"),
    ("wearables", "Wearables", "GPS smartwatches & fitness wearables"),
    ("footwear", "Footwear & Fashion", "Running shoes & everyday sneakers across Myntra, Meesho & Flipkart"),
]


def _build_history(base_price: int, current_lowest: int, seed: int, verdict: str):
    today = date(2026, 12, 21)
    history = []
    total_days = 365
    for i in range(total_days, -1, -3):
        d = today - timedelta(days=i)
        progress = (total_days - i) / total_days
        seasonal = math.sin((i + seed * 17) / 21) * 0.045 + math.cos((i + seed * 9) / 48) * 0.03
        festive = -0.065 if 35 <= i <= 65 else 0.0
        if verdict == "BUY_NOW":
            trend = base_price * (1.06 - 0.08 * progress)
        elif verdict == "WAIT":
            trend = base_price * (0.97 + 0.06 * progress)
        else:
            trend = base_price * (1.01 - 0.01 * progress)

        raw_online = round((trend * (1 + seasonal + festive)) / 100) * 100
        min_online = current_lowest if i == 0 else max(round(base_price * 0.78), raw_online)
        avg_online = round((min_online * 1.045) / 100) * 100

        history.append(
            {
                "date": d.isoformat(),
                "min_online_price": min_online,
                "avg_online_price": avg_online,
            }
        )

    forecast = []
    target_delta = -0.075 if verdict == "WAIT" else (0.035 if verdict == "BUY_NOW" else -0.01)
    for day in range(3, 31, 3):
        d = today + timedelta(days=day)
        t = day / 30
        predicted = round((current_lowest * (1 + target_delta * t + math.sin(t * math.pi) * 0.008)) / 100) * 100
        uncertainty = round((current_lowest * (0.014 + 0.028 * t)) / 100) * 100
        forecast.append(
            {
                "date": d.isoformat(),
                "predictedPrice": predicted,
                "lowerBound": predicted - uncertainty,
                "upperBound": predicted + uncertainty,
            }
        )

    p90 = [p["min_online_price"] for p in history[-30:]]
    p30 = [p["min_online_price"] for p in history[-10:]]
    all_p = [p["min_online_price"] for p in history]
    metrics = {
        "currentLowest": current_lowest,
        "avg30d": round(sum(p30) / len(p30)),
        "avg90d": round(sum(p90) / len(p90)),
        "allTimeLow": min(*all_p, current_lowest),
        "allTimeHigh": max(all_p),
        "predicted30dLow": min(f["predictedPrice"] for f in forecast),
    }
    return history, forecast, metrics


PRODUCTS_SEED = [
    {
        "id": "prod-macbook-air-m3",
        "slug": "apple-macbook-air-13-m3-16gb-512gb",
        "name": 'Apple MacBook Air 13" M3 (16GB RAM / 512GB SSD)',
        "brand": "Apple",
        "category": "laptops",
        "short_description": '13.6-inch Liquid Retina, Apple M3 8-core CPU, 16GB Unified Memory, 512GB SSD.',
        "mrp": 134900,
        "trending_drop_percent": 11,
        "featured_comparison": True,
        "specs": [
            {"label": "Processor", "value": "Apple M3 (8-Core CPU / 10-Core GPU)"},
            {"label": "Memory & Storage", "value": "16GB Unified / 512GB SSD"},
            {"label": "Display", "value": '13.6" Liquid Retina (500 nits)'},
            {"label": "Weight", "value": "1.24 kg · Fanless Aluminum"},
        ],
        "offers": [
            ("mba-amz", "amazon", "Amazon.in", "marketplace", 114900, 0, True, "Tomorrow by 9 PM", "Clicktech Retail · GST invoice", "https://www.amazon.in/dp/B0DEMO_MBA_M3", 18),
            ("mba-flp", "flipkart", "Flipkart", "marketplace", 116490, 0, True, "2 days", "SuperComNet · Open-box delivery", "https://www.flipkart.com/p/demo-mba-m3", 34),
            ("mba-crm", "croma", "Croma Online", "retail_chain_online", 117900, 0, True, "Express 4 hrs (select PINs)", "Official Croma Store", "https://www.croma.com/p/demo-mba-m3", 45),
            ("mba-rel", "reliance", "Reliance Digital", "retail_chain_online", 118990, 0, True, "2–3 days", "ResQ Warranty Eligible", "https://www.reliancedigital.in/p/demo-mba-m3", 62),
            ("mba-cliq", "tatacliq", "Tata CLiQ", "marketplace", 120500, 0, True, "3 days", "Authorized Apple Seller", "https://www.tatacliq.com/p/demo-mba-m3", 90),
        ],
        "intel": (121000, 114900, 1, "BUY_NOW", 0.86, "Strong Buy Window — Near 1-Year Low",
                  "Current lowest online offer (₹1,14,900 on Amazon.in) sits ~6% below its 90-day average across tracked marketplaces.",
                  ["Currently ₹6,000+ below 90-day average across Amazon, Flipkart, and Croma Online.",
                   "Historical pattern shows post-December pricing rebounds by 3–4% once year-end inventory clears.",
                   "Amazon.in currently undercuts Flipkart by ₹1,590 and Tata CLiQ by ₹5,600."], 3.5),
    },
    {
        "id": "prod-lenovo-loq-rtx4060",
        "slug": "lenovo-loq-15-ryzen-7-rtx-4060-16gb",
        "name": "Lenovo LOQ 15 (Ryzen 7 7435HS / RTX 4060 / 24GB / 512GB)",
        "brand": "Lenovo",
        "category": "laptops",
        "short_description": '15.6" FHD 144Hz 100% sRGB gaming & engineering laptop with RTX 4060 8GB.',
        "mrp": 109990,
        "trending_drop_percent": 8,
        "featured_comparison": True,
        "specs": [
            {"label": "Processor", "value": "AMD Ryzen 7 7435HS"},
            {"label": "Graphics", "value": "NVIDIA GeForce RTX 4060 8GB (105W)"},
            {"label": "Display", "value": '15.6" IPS 144Hz · 100% sRGB'},
            {"label": "Memory & Storage", "value": "24GB DDR5 / 512GB Gen4 SSD"},
        ],
        "offers": [
            ("loq-flp", "flipkart", "Flipkart", "marketplace", 85990, 0, True, "Tomorrow", "SVPeripherals · 7-day replacement", "https://www.flipkart.com/p/demo-lenovo-loq", 24),
            ("loq-amz", "amazon", "Amazon.in", "marketplace", 87490, 0, True, "2 days", "Appario / Clicktech Retail", "https://www.amazon.in/dp/B0DEMO_LOQ15", 30),
            ("loq-vjy", "vijaysales", "Vijay Sales", "retail_chain_online", 89990, 0, True, "2–4 days", "Brand Warranty Included", "https://www.vijaysales.com/p/demo-lenovo-loq", 75),
            ("loq-crm", "croma", "Croma Online", "retail_chain_online", 91490, 0, False, "Out of stock online", "Notify when restocked", "https://www.croma.com/p/demo-lenovo-loq", 110),
        ],
        "intel": (89000, 85990, 2, "BUY_NOW", 0.81, "Good Time to Buy — Below 30-Day Median",
                  "Flipkart (₹85,990) and Amazon.in (₹87,490) are priced near the lowest online band seen in the past 6 months.",
                  ["RTX 4060 laptops in this tier rarely dip below ₹84,990 outside major sale events.",
                   "24GB DDR5 configuration saves an extra ₹3,200 upgrade cost."], 2.2),
    },
    {
        "id": "prod-thinkpad-e14",
        "slug": "lenovo-thinkpad-e14-gen6-ultra-5",
        "name": "Lenovo ThinkPad E14 Gen 6 (Intel Core Ultra 5 / 16GB / 512GB)",
        "brand": "Lenovo",
        "category": "laptops",
        "short_description": '14" WUXGA anti-glare business ultrabook with spill-resistant keyboard & aluminum lid.',
        "mrp": 88900,
        "trending_drop_percent": None,
        "featured_comparison": False,
        "specs": [
            {"label": "Processor", "value": "Intel Core Ultra 5 125U"},
            {"label": "Memory & Storage", "value": "16GB DDR5 / 512GB NVMe"},
            {"label": "Display", "value": '14" WUXGA (1920×1200) Anti-Glare'},
            {"label": "Ports", "value": "Thunderbolt 4, USB-C, RJ-45, HDMI 2.1"},
        ],
        "offers": [
            ("tp-amz", "amazon", "Amazon.in", "marketplace", 72490, 0, True, "2 days", "Authorized Business Partner", "https://www.amazon.in/dp/B0DEMO_THINKPAD", 41),
            ("tp-flp", "flipkart", "Flipkart", "marketplace", 73990, 0, True, "3 days", "GST B2B Invoice Eligible", "https://www.flipkart.com/p/demo-thinkpad-e14", 58),
            ("tp-rel", "reliance", "Reliance Digital", "retail_chain_online", 74990, 0, True, "3–4 days", "1-Yr Premier Support", "https://www.reliancedigital.in/p/demo-thinkpad-e14", 95),
        ],
        "intel": (68500, 72490, 3, "WAIT", 0.77, "Wait Recommended — Above 90-Day Baseline",
                  "Current online pricing is ~6% higher than November corporate-clearance levels. Forecast indicates a moderate drop within 2–3 weeks.",
                  ["Current lowest sits ₹3,900+ above the 90-day moving average.",
                   "Enterprise SKUs typically see end-of-quarter online discounts late in the month.",
                   "Estimated 5–8% downward correction window in the next 21 days."], -6.8),
    },
    {
        "id": "prod-asus-zenbook-14-oled",
        "slug": "asus-zenbook-14-oled-ultra-7-16gb",
        "name": "ASUS Zenbook 14 OLED (Core Ultra 7 / 16GB / 1TB SSD)",
        "brand": "ASUS",
        "category": "laptops",
        "short_description": '1.2 kg slim EVO laptop with 3K 120Hz Lumina OLED panel & 75Wh battery.',
        "mrp": 124990,
        "trending_drop_percent": None,
        "featured_comparison": False,
        "specs": [
            {"label": "Processor", "value": "Intel Core Ultra 7 155H"},
            {"label": "Display", "value": '14" 3K (2880×1800) 120Hz OLED'},
            {"label": "Memory & Storage", "value": "16GB LPDDR5X / 1TB PCIe 4.0"},
            {"label": "Battery", "value": "75Wh · USB-C Easy Charge"},
        ],
        "offers": [
            ("zb-amz", "amazon", "Amazon.in", "marketplace", 102990, 0, True, "Tomorrow", "ASUS Official Storefront", "https://www.amazon.in/dp/B0DEMO_ZENBOOK", 14),
            ("zb-crm", "croma", "Croma Online", "retail_chain_online", 104990, 0, True, "Same-day express", "In-store pickup ready", "https://www.croma.com/p/demo-zenbook-14", 33),
            ("zb-flp", "flipkart", "Flipkart", "marketplace", 105490, 0, True, "2 days", "RetailNet", "https://www.flipkart.com/p/demo-zenbook-14", 51),
            ("zb-vjy", "vijaysales", "Vijay Sales", "retail_chain_online", 105990, 0, True, "2 days", "Brand Warranty", "https://www.vijaysales.com/p/demo-zenbook-14", 72),
        ],
        "intel": (102000, 102990, 4, "NEUTRAL", 0.72, "Fair Market Price — Stable Band",
                  "Prices across Amazon, Croma Online, and Flipkart are tightly clustered within 2% of the 90-day average.",
                  ["Low historical volatility (±2.4%) over the past 60 days.",
                   "Buy now if you need it immediately; no strong short-term spike or drop signal."], -1.2),
    },
    {
        "id": "prod-iphone-16-128",
        "slug": "apple-iphone-16-128gb-ultramarine",
        "name": "Apple iPhone 16 (128GB)",
        "brand": "Apple",
        "category": "smartphones",
        "short_description": '6.1" Super Retina XDR OLED, A18 chip, 48MP Fusion camera, Camera Control button.',
        "mrp": 79900,
        "trending_drop_percent": 9,
        "featured_comparison": True,
        "specs": [
            {"label": "Chipset", "value": "Apple A18 (3nm)"},
            {"label": "Display", "value": '6.1" Super Retina XDR OLED'},
            {"label": "Camera", "value": "48MP Fusion + 12MP Ultra Wide"},
            {"label": "Connectivity", "value": "5G, Wi-Fi 7, USB-C"},
        ],
        "offers": [
            ("ip16-flp", "flipkart", "Flipkart", "marketplace", 71999, 0, True, "Tomorrow", "SuperComNet · Open-box check", "https://www.flipkart.com/p/demo-iphone-16", 11),
            ("ip16-amz", "amazon", "Amazon.in", "marketplace", 72900, 0, True, "Tomorrow", "Appario / Clicktech Retail", "https://www.amazon.in/dp/B0DEMO_IPHONE16", 19),
            ("ip16-crm", "croma", "Croma Online", "retail_chain_online", 73490, 0, True, "4 hrs express", "Croma Authorized Apple Reseller", "https://www.croma.com/p/demo-iphone-16", 29),
            ("ip16-rel", "reliance", "Reliance Digital", "retail_chain_online", 73900, 0, True, "1–2 days", "Store pickup available", "https://www.reliancedigital.in/p/demo-iphone-16", 44),
            ("ip16-vjy", "vijaysales", "Vijay Sales", "retail_chain_online", 73490, 0, True, "2 days", "GST Invoice", "https://www.vijaysales.com/p/demo-iphone-16", 65),
        ],
        "intel": (75500, 71999, 5, "BUY_NOW", 0.84, "Strong Value — ₹7,901 Off MRP",
                  "Flipkart and Amazon.in are currently matching festive-level discounts without requiring co-branded cards.",
                  ["Priced ₹3,500 below the 90-day average across Indian marketplaces.",
                   "Historically stabilizes near ₹73,900–₹74,900 between major sale events."], 2.6),
    },
    {
        "id": "prod-galaxy-s24-256",
        "slug": "samsung-galaxy-s24-5g-256gb",
        "name": "Samsung Galaxy S24 5G (8GB / 256GB)",
        "brand": "Samsung",
        "category": "smartphones",
        "short_description": '6.2" Dynamic AMOLED 2X 120Hz compact flagship with Galaxy AI & 7 years of OS updates.',
        "mrp": 79999,
        "trending_drop_percent": 14,
        "featured_comparison": False,
        "specs": [
            {"label": "Display", "value": '6.2" LTPO AMOLED 2X (1–120Hz)'},
            {"label": "Storage", "value": "256GB UFS 4.0 · 8GB RAM"},
            {"label": "Camera", "value": "50MP OIS + 10MP 3x Telephoto + 12MP UW"},
            {"label": "Support", "value": "7 Years OS & Security Updates"},
        ],
        "offers": [
            ("s24-amz", "amazon", "Amazon.in", "marketplace", 62499, 0, True, "Tomorrow", "Darshita Etel · Brand Warranty", "https://www.amazon.in/dp/B0DEMO_GALAXY_S24", 16),
            ("s24-flp", "flipkart", "Flipkart", "marketplace", 63999, 0, True, "2 days", "Authorized Samsung Seller", "https://www.flipkart.com/p/demo-galaxy-s24", 28),
            ("s24-rel", "reliance", "Reliance Digital", "retail_chain_online", 64999, 0, True, "2 days", "Store Exchange Supported", "https://www.reliancedigital.in/p/demo-galaxy-s24", 47),
            ("s24-crm", "croma", "Croma Online", "retail_chain_online", 64999, 0, True, "Express pickup", "Live demo unit nearby", "https://www.croma.com/p/demo-galaxy-s24", 63),
        ],
        "intel": (64000, 62499, 6, "WAIT", 0.79, "Wait 2–3 Weeks — Successor Cycle Pressure",
                  "Even after recent cuts, next-gen flagship announcements historically trigger another 6–9% online clearance drop.",
                  ["Observed downward slope of ~₹1,400/month over the last 60 days.",
                   "Online marketplaces typically bundle extra instant bank rebates closer to launch windows."], -7.4),
    },
    {
        "id": "prod-oneplus-13r-256",
        "slug": "oneplus-13r-5g-12gb-256gb",
        "name": "OnePlus 13R 5G (12GB RAM / 256GB)",
        "brand": "OnePlus",
        "category": "smartphones",
        "short_description": 'Snapdragon 8 Gen 3, 6000mAh silicon-carbon battery, 1.5K ProXDR 120Hz display.',
        "mrp": 44999,
        "trending_drop_percent": None,
        "featured_comparison": False,
        "specs": [
            {"label": "Processor", "value": "Qualcomm Snapdragon 8 Gen 3"},
            {"label": "Battery", "value": "6000mAh · 80W SUPERVOOC"},
            {"label": "Display", "value": '6.78" 1.5K LTPO AMOLED 120Hz'},
            {"label": "Memory", "value": "12GB LPDDR5X / 256GB UFS 4.0"},
        ],
        "offers": [
            ("op13r-amz", "amazon", "Amazon.in", "marketplace", 39999, 0, True, "Tomorrow", "Amazon Authorized Partner", "https://www.amazon.in/dp/B0DEMO_ONEPLUS13R", 22),
            ("op13r-crm", "croma", "Croma Online", "retail_chain_online", 40999, 0, True, "Same-day pickup", "Official Retail Partner", "https://www.croma.com/p/demo-oneplus-13r", 38),
            ("op13r-rel", "reliance", "Reliance Digital", "retail_chain_online", 40999, 0, True, "2 days", "GST Billing", "https://www.reliancedigital.in/p/demo-oneplus-13r", 52),
        ],
        "intel": (41500, 39999, 7, "BUY_NOW", 0.83, "Lowest Tracked Online Price",
                  "Priced cleanly at ₹39,999 on Amazon.in with ₹1,000 lower cost than Croma Online and Reliance Digital.",
                  ["Matches all-time low tracked across major Indian online marketplaces.",
                   "High stock availability with next-day delivery."], 1.8),
    },
    {
        "id": "prod-sony-wh1000xm5",
        "slug": "sony-wh-1000xm5-wireless-anc-headphones",
        "name": "Sony WH-1000XM5 Wireless Noise Cancelling Headphones",
        "brand": "Sony",
        "category": "audio",
        "short_description": "Industry-leading dual-processor ANC, 30-hour battery, multipoint Bluetooth 5.2.",
        "mrp": 34990,
        "trending_drop_percent": 16,
        "featured_comparison": True,
        "specs": [
            {"label": "Noise Cancellation", "value": "8 Microphones · Auto NC Optimizer"},
            {"label": "Battery Life", "value": "Up to 30 Hours (ANC On)"},
            {"label": "Connectivity", "value": "Multipoint Bluetooth 5.2 · LDAC"},
            {"label": "Weight", "value": "250g · Soft Fit Leather"},
        ],
        "offers": [
            ("xm5-flp", "flipkart", "Flipkart", "marketplace", 24990, 0, True, "Tomorrow", "RetailNet · Brand Warranty", "https://www.flipkart.com/p/demo-sony-xm5", 12),
            ("xm5-amz", "amazon", "Amazon.in", "marketplace", 25490, 0, True, "Tomorrow", "Clicktech Retail", "https://www.amazon.in/dp/B0DEMO_SONYXM5", 19),
            ("xm5-cliq", "tatacliq", "Tata CLiQ", "marketplace", 26990, 0, True, "2–3 days", "Sony Center Partner", "https://www.tatacliq.com/p/demo-sony-xm5", 49),
            ("xm5-crm", "croma", "Croma Online", "retail_chain_online", 27490, 0, True, "4 hrs express", "Croma Audio Zone", "https://www.croma.com/p/demo-sony-xm5", 61),
        ],
        "intel": (27500, 24990, 8, "BUY_NOW", 0.89, "All-Time Low Territory — High Confidence Buy",
                  "At ₹24,990 on Flipkart, the XM5 is ~₹2,900 below its 90-day average and near historical flash-sale lows.",
                  ["90-day average is ₹27,900; current price sits in the bottom 8% of annual observations.",
                   "Flipkart leads Amazon.in by ₹500 and Tata CLiQ by ₹2,000 right now."], 4.1),
    },
    {
        "id": "prod-nothing-ear-a",
        "slug": "nothing-ear-a-anc-earbuds",
        "name": "Nothing Ear (a) Wireless ANC Earbuds (45dB)",
        "brand": "Nothing",
        "category": "audio",
        "short_description": "45dB Smart Active Noise Cancellation, Hi-Res LDAC, 42.5h total playback.",
        "mrp": 9999,
        "trending_drop_percent": None,
        "featured_comparison": False,
        "specs": [
            {"label": "ANC", "value": "Up to 45dB Adaptive ANC"},
            {"label": "Driver", "value": "11mm Dynamic Driver · LDAC"},
            {"label": "Battery", "value": "42.5 hrs with Case"},
            {"label": "Protection", "value": "IP54 Water & Dust Resistant"},
        ],
        "offers": [
            ("nea-flp", "flipkart", "Flipkart", "marketplace", 5999, 0, True, "Tomorrow", "Exclusive Launch Partner", "https://www.flipkart.com/p/demo-nothing-ear-a", 20),
            ("nea-myntra", "myntra", "Myntra", "marketplace", 6299, 0, True, "2 days", "Tech & Lifestyle Store", "https://www.myntra.com/p/demo-nothing-ear-a", 35),
            ("nea-amz", "amazon", "Amazon.in", "marketplace", 6499, 0, True, "2–3 days", "Third-Party Reseller", "https://www.amazon.in/dp/B0DEMO_NOTHING_EARA", 68),
            ("nea-meesho", "meesho", "Meesho Mall", "marketplace", 6199, 0, True, "3–4 days", "Meesho Mall Verified Brand", "https://www.meesho.com/p/demo-nothing-ear-a", 82),
        ],
        "intel": (6500, 5999, 9, "NEUTRAL", 0.74, "Steady Pricing — Minor Fluctuations Only",
                  "Available under ₹6,300 across Flipkart, Meesho Mall, and Myntra with minimal seasonal swings.",
                  ["Tracks within ₹300 of its 60-day median.",
                   "Flipkart and Meesho Mall lead online right now."], -1.5),
    },
    {
        "id": "prod-lg-27up850n-monitor",
        "slug": "lg-ultrafine-27-4k-usbc-monitor",
        "name": 'LG UltraFine 27" 4K UHD IPS Monitor (USB-C 90W PD)',
        "brand": "LG",
        "category": "monitors",
        "short_description": '27" 4K UHD (3840×2160) VESA DisplayHDR 400, 95% DCI-P3, single-cable USB-C 90W.',
        "mrp": 45000,
        "trending_drop_percent": 10,
        "featured_comparison": False,
        "specs": [
            {"label": "Resolution", "value": "3840×2160 (4K UHD) IPS"},
            {"label": "Color", "value": "95% DCI-P3 · Factory Calibrated"},
            {"label": "Power Delivery", "value": "USB-C 90W + 2× HDMI + DP"},
            {"label": "Stand", "value": "Height, Pivot & Tilt Adjustable"},
        ],
        "offers": [
            ("lg27-amz", "amazon", "Amazon.in", "marketplace", 31490, 0, True, "2 days", "Clicktech Retail", "https://www.amazon.in/dp/B0DEMO_LG27UP850", 25),
            ("lg27-flp", "flipkart", "Flipkart", "marketplace", 32490, 0, True, "3 days", "RetailNet", "https://www.flipkart.com/p/demo-lg-27up850", 44),
            ("lg27-vjy", "vijaysales", "Vijay Sales", "retail_chain_online", 33990, 0, True, "3–4 days", "LG Brand Warranty", "https://www.vijaysales.com/p/demo-lg-27up850", 91),
        ],
        "intel": (33200, 31490, 10, "BUY_NOW", 0.82, "Strong Deal for Creator & MacBook Setups",
                  "Amazon.in (₹31,490) and Flipkart (₹32,490) are both well below the ₹34,500 90-day average.",
                  ["4K 90W USB-C monitors rarely stay under ₹31,500 for more than 10–14 days.",
                   "Saves ₹1,000 compared with Flipkart and ₹2,500 vs Vijay Sales."], 3.8),
    },
    {
        "id": "prod-garmin-forerunner-265",
        "slug": "garmin-forerunner-265-amoled-gps-watch",
        "name": "Garmin Forerunner 265 AMOLED GPS Running Smartwatch",
        "brand": "Garmin",
        "category": "wearables",
        "short_description": 'Dual-band GPS, bright 1.3" AMOLED, Training Readiness & 13-day smartwatch battery.',
        "mrp": 50490,
        "trending_drop_percent": None,
        "featured_comparison": False,
        "specs": [
            {"label": "Display", "value": '1.3" AMOLED Touchscreen + 5 Buttons'},
            {"label": "GPS", "value": "SatIQ Multi-Band GNSS"},
            {"label": "Battery", "value": "Up to 13 Days (Smartwatch Mode)"},
            {"label": "Sensors", "value": "Elevate v4 HR, Pulse Ox, HRV"},
        ],
        "offers": [
            ("g265-amz", "amazon", "Amazon.in", "marketplace", 42990, 0, True, "2 days", "Garmin India Authorized", "https://www.amazon.in/dp/B0DEMO_GARMIN265", 37),
            ("g265-cliq", "tatacliq", "Tata CLiQ", "marketplace", 43990, 0, True, "3 days", "Official Distributor", "https://www.tatacliq.com/p/demo-garmin-265", 60),
            ("g265-flp", "flipkart", "Flipkart", "marketplace", 44490, 0, True, "3 days", "SuperComNet", "https://www.flipkart.com/p/demo-garmin-265", 77),
        ],
        "intel": (40500, 42990, 11, "WAIT", 0.75, "Wait — Currently Above Average Marathon Season Offers",
                  "Price has crept back toward ₹43,000 after recent promos. Forecast shows a likely dip toward ₹39,500.",
                  ["90-day low was ₹38,990 during October sales.",
                   "Expect a 6–8% drop in the next 3 weeks based on seasonal fitness retail cycles."], -6.5),
    },
    {
        "id": "prod-asics-nimbus-26",
        "slug": "asics-gel-nimbus-26-running-shoes",
        "name": "ASICS GEL-Nimbus 26 Men’s Running Shoes",
        "brand": "ASICS",
        "category": "footwear",
        "short_description": "Max-cushion neutral road runner with FF BLAST PLUS ECO & Hybrid ASICSGRIP outsole.",
        "mrp": 16999,
        "trending_drop_percent": 18,
        "featured_comparison": False,
        "specs": [
            {"label": "Cushioning", "value": "FF BLAST PLUS ECO + PureGEL"},
            {"label": "Outsole", "value": "Hybrid ASICSGRIP Rubber"},
            {"label": "Drop / Weight", "value": "8mm Drop · 304g"},
            {"label": "Fit", "value": "Engineered Knit Upper (Neutral)"},
        ],
        "offers": [
            ("nim-myntra", "myntra", "Myntra", "marketplace", 11499, 0, True, "2 days", "ASICS India Official · Easy Size Exchange", "https://www.myntra.com/p/demo-asics-nimbus-26", 15),
            ("nim-flp", "flipkart", "Flipkart", "marketplace", 11899, 0, True, "2–3 days", "HSAtlastradeFashion", "https://www.flipkart.com/p/demo-asics-nimbus-26", 26),
            ("nim-amz", "amazon", "Amazon.in", "marketplace", 12499, 0, True, "2 days", "Cocoblu Retail", "https://www.amazon.in/dp/B0DEMO_ASICS26", 42),
            ("nim-meesho", "meesho", "Meesho Mall", "marketplace", 11799, 99, True, "4 days", "Meesho Mall Partner · ₹99 shipping", "https://www.meesho.com/p/demo-asics-nimbus-26", 54),
            ("nim-cliq", "tatacliq", "Tata CLiQ", "marketplace", 12299, 0, True, "3 days", "Tata CLiQ Fashion", "https://www.tatacliq.com/p/demo-asics-nimbus-26", 70),
        ],
        "intel": (13200, 11499, 12, "BUY_NOW", 0.87, "32% Below MRP — Best Window Across Fashion Marketplaces",
                  "Myntra (₹11,499) and Flipkart (₹11,899) are both trading at multi-month lows.",
                  ["Popular UK 8–10 sizes tend to sell out quickly below ₹12,000.",
                   "Myntra offers ₹400 lower effective price than Flipkart and ₹1,000 below Amazon.in."], 5.2),
    },
]


def seed_database(session: Session | None = None) -> dict[str, int]:
    """Idempotently seeds Shopwell online demonstration data into PostgreSQL without deleting user rows."""
    owns_session = session is None
    db = session or SessionLocal()
    counts = {"categories": 0, "products": 0, "images": 0, "offers": 0}
    now = datetime.now(timezone.utc)

    try:
        for slug, name, desc in CATEGORIES:
            existing_cat = db.get(Category, slug)
            if not existing_cat:
                db.add(Category(slug=slug, name=name, description=desc))
                counts["categories"] += 1
            else:
                existing_cat.name = name
                existing_cat.description = desc

        db.flush()

        for p_data in PRODUCTS_SEED:
            existing_prod = db.get(Product, p_data["id"])
            if not existing_prod:
                images = resolve_product_images(
                    p_data["slug"],
                    p_data["name"],
                    p_data["category"],
                    [(o[1], o[2]) for o in p_data["offers"]],
                )
                primary_url = images[0].image_url
                prod = Product(
                    id=p_data["id"],
                    slug=p_data["slug"],
                    name=p_data["name"],
                    brand=p_data["brand"],
                    category_slug=p_data["category"],
                    short_description=p_data["short_description"],
                    primary_image_url=primary_url,
                    mrp=p_data["mrp"],
                    specs=p_data["specs"],
                    rating=None,
                    review_count=None,
                    trending_drop_percent=p_data["trending_drop_percent"],
                    featured_comparison=p_data["featured_comparison"],
                    is_demo_data=True,
                )
                db.add(prod)
                db.flush()
                counts["products"] += 1

                marketplace_img_map: dict[str, str] = {}
                for idx, img in enumerate(images):
                    img_id = f"{p_data['id']}-img-{idx}"
                    db.add(
                        ProductImage(
                            id=img_id,
                            product_id=p_data["id"],
                            marketplace_id=img.marketplace_id,
                            marketplace_name=img.marketplace_name,
                            image_url=img.image_url,
                            cdn_url=img.cdn_url,
                            alt_text=img.alt_text,
                            source_type=img.source_type,
                            source_provider=img.source_provider,
                            license_mode=img.license_mode,
                            source_hash=img.source_hash,
                            status="active",
                            is_primary=img.is_primary,
                            display_order=img.display_order,
                            width=img.width,
                            height=img.height,
                        )
                    )
                    if img.marketplace_id:
                        marketplace_img_map[img.marketplace_id] = img.image_url
                    counts["images"] += 1

                for (
                    offer_id,
                    m_id,
                    m_name,
                    m_type,
                    price,
                    shipping,
                    in_stock,
                    delivery,
                    seller,
                    url,
                    mins_ago,
                ) in p_data["offers"]:
                    db.add(
                        OnlineOffer(
                            id=offer_id,
                            product_id=p_data["id"],
                            marketplace_id=m_id,
                            marketplace_name=m_name,
                            marketplace_type=m_type,
                            price=price,
                            original_mrp=p_data["mrp"],
                            shipping_cost=shipping,
                            total_price=price + shipping,
                            in_stock=in_stock,
                            delivery_estimate=delivery,
                            seller_note=seller,
                            url=url,
                            listing_image_url=marketplace_img_map.get(m_id, primary_url),
                            is_demo_data=True,
                            last_updated_at=now - timedelta(minutes=mins_ago),
                        )
                    )
                    counts["offers"] += 1

                base_p, cur_low, h_seed, verdict, conf, head, summ, rat, exp_chg = p_data["intel"]
                hist, forecast, metrics = _build_history(base_p, cur_low, h_seed, verdict)
                metrics["expectedChangePercent"] = exp_chg

                for pt in hist:
                    db.add(
                        PriceHistoryPoint(
                            product_id=p_data["id"],
                            recorded_date=pt["date"],
                            min_online_price=pt["min_online_price"],
                            avg_online_price=pt["avg_online_price"],
                        )
                    )

                db.add(
                    PriceIntelligenceRecord(
                        id=f"{p_data['id']}-intel",
                        product_id=p_data["id"],
                        verdict=verdict,
                        confidence=conf,
                        headline=head,
                        summary=summ,
                        rationale=rat,
                        metrics=metrics,
                        forecast=forecast,
                    )
                )
            else:
                # Sync online-only intelligence & image assets onto already-seeded rows
                images = resolve_product_images(
                    p_data["slug"],
                    p_data["name"],
                    p_data["category"],
                    [(o[1], o[2]) for o in p_data["offers"]],
                )
                primary_url = images[0].image_url
                existing_prod.primary_image_url = primary_url
                for idx, img in enumerate(images):
                    existing_img = db.get(ProductImage, f"{p_data['id']}-img-{idx}")
                    if existing_img:
                        if existing_img.image_url != img.image_url:
                            existing_img.image_url = img.image_url
                            existing_img.source_type = img.source_type
                            existing_img.source_provider = img.source_provider
                        existing_img.source_hash = img.source_hash
                        existing_img.license_mode = img.license_mode
                for offer_row in existing_prod.online_offers:
                    if offer_row.listing_image_url and offer_row.listing_image_url.startswith("/placeholders/"):
                        offer_row.listing_image_url = primary_url

                base_p, cur_low, h_seed, verdict, conf, head, summ, rat, exp_chg = p_data["intel"]
                _, forecast, metrics = _build_history(base_p, cur_low, h_seed, verdict)
                metrics["expectedChangePercent"] = exp_chg
                existing_intel = db.get(PriceIntelligenceRecord, f"{p_data['id']}-intel")
                if existing_intel:
                    existing_intel.headline = head
                    existing_intel.summary = summ
                    existing_intel.rationale = rat
                    existing_intel.metrics = metrics
                    existing_intel.forecast = forecast

        # Seed 2 initial demo watchlist rows only if watchlist table is empty
        existing_watch = db.scalar(select(WatchlistItem.id).limit(1))
        if existing_watch is None:
            db.add(
                WatchlistItem(
                    client_id="default-local",
                    product_slug="apple-macbook-air-13-m3-16gb-512gb",
                    saved_price=118900,
                    target_price=112000,
                )
            )
            db.add(
                WatchlistItem(
                    client_id="default-local",
                    product_slug="sony-wh-1000xm5-wireless-anc-headphones",
                    saved_price=26990,
                    target_price=24500,
                )
            )

        db.commit()
        return counts
    finally:
        if owns_session:
            db.close()


if __name__ == "__main__":
    result = seed_database()
    print("Seeded Shopwell PostgreSQL:", result)
