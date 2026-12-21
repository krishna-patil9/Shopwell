import os
import re

import httpx
from sqlalchemy.orm import Session

from app.schemas.catalog import (
    CopilotChatRequest,
    CopilotChatResponse,
    CopilotComparisonRowOut,
    CopilotConfirmationActionOut,
    ProductDetailOut,
    ProductSummaryOut,
)
from app.services import catalog_service


def _extract_budget_inr(message: str) -> int | None:
    """Extracts an INR budget ceiling from phrases like 'under 60,000', 'below ₹60k', 'under 1.2L'."""
    text = message.lower().replace(",", "")
    lakh_match = re.search(r"(?:under|below|max|within|budget)\s*₹?\s*(\d+(?:\.\d+)?)\s*(?:l|lac|lakh)\b", text)
    if lakh_match:
        return int(float(lakh_match.group(1)) * 100000)

    k_match = re.search(r"(?:under|below|max|within|budget)\s*₹?\s*(\d+(?:\.\d+)?)\s*k\b", text)
    if k_match:
        return int(float(k_match.group(1)) * 1000)

    num_match = re.search(r"(?:under|below|max|within|budget)\s*₹?\s*(\d{4,7})\b", text)
    if num_match:
        return int(num_match.group(1))
    return None


def _detect_category(message: str) -> str | None:
    text = message.lower()
    mapping = {
        "laptops": ("laptop", "macbook", "notebook", "thinkpad", "zenbook", "loq", "ultrabook"),
        "smartphones": ("phone", "smartphone", "iphone", "galaxy", "oneplus", "mobile", "5g"),
        "audio": ("headphone", "earbud", "anc", "sony", "xm5", "nothing ear", "audio"),
        "monitors": ("monitor", "display", "4k", "screen"),
        "wearables": ("watch", "smartwatch", "garmin", "forerunner", "fitness"),
        "footwear": ("shoe", "shoes", "running", "sneaker", "asics", "nimbus"),
    }
    for slug, keywords in mapping.items():
        if any(kw in text for kw in keywords):
            return slug
    return None


def _format_inr(amount: int) -> str:
    return f"₹{amount:,}"


def _build_gemini_prompt(
    user_message: str,
    products: list[ProductSummaryOut],
    focused_detail: ProductDetailOut | None,
) -> str:
    lines = [
        "You are Shopwell AI Shopping Copilot. Answer concisely and neutrally using ONLY the verified online marketplace facts below.",
        "Never invent prices, discounts, ratings, physical stores, or marketplace listings not present in the facts.",
        f"User question: {user_message}",
        "Database facts:",
    ]
    if focused_detail:
        intel = focused_detail.intelligence
        lines.append(
            f"- Focused product: {focused_detail.name} | MRP {_format_inr(focused_detail.mrp)} | "
            f"90d avg {_format_inr(intel.metrics.avg90d)} | 1Y low {_format_inr(intel.metrics.allTimeLow)} | "
            f"Verdict {intel.verdict} ({round(intel.confidence * 100)}% confidence): {intel.summary}"
        )
        for o in focused_detail.onlineOffers[:5]:
            lines.append(
                f"  * {o.marketplaceName}: {_format_inr(o.totalPrice)} ({'In stock' if o.inStock else 'Out of stock'}, {o.deliveryEstimate})"
            )
    for p in products[:4]:
        lines.append(
            f"- {p.name}: lowest online {_format_inr(p.lowestOnlinePrice)} on {p.bestMarketplaceName}, "
            f"MRP {_format_inr(p.mrp)}, verdict {p.verdict}"
        )
    return "\n".join(lines)


async def _try_gemini_synthesis(prompt: str) -> str | None:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None

    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.2, "maxOutputTokens": 320},
    }
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(endpoint, params={"key": api_key}, json=payload)
            if resp.status_code != 200:
                return None
            data = resp.json()
            candidates = data.get("candidates") or []
            if not candidates:
                return None
            parts = (candidates[0].get("content") or {}).get("parts") or []
            text = "".join(p.get("text", "") for p in parts).strip()
            return text or None
    except Exception:
        return None


async def handle_copilot_chat(db: Session, req: CopilotChatRequest) -> CopilotChatResponse:
    """Grounded AI Shopping Copilot querying PostgreSQL catalog, offers, and price history."""
    msg = req.message.strip()
    msg_lower = msg.lower()
    budget = _extract_budget_inr(msg)
    detected_cat = _detect_category(msg)

    activity_steps: list[str] = ["Queried PostgreSQL online marketplace catalog"]

    focused_detail: ProductDetailOut | None = None
    if req.productSlug:
        focused_detail = catalog_service.get_product_by_slug(db, req.productSlug)
        if focused_detail:
            activity_steps.append(f"Loaded price history & marketplace offers for {focused_detail.name}")

    # Search catalog matching keywords or category + budget
    search_res = catalog_service.search_products(
        db,
        q=None if detected_cat and budget else msg if not req.productSlug else None,
        category=detected_cat or "all",
        max_price=budget,
        sort="price_asc" if ("cheapest" in msg_lower or "lowest" in msg_lower or budget) else "relevance",
        limit=4,
    )

    matched_products = search_res.items

    # If keyword search across full sentence returned empty, match category + budget
    if not matched_products and not req.productSlug:
        fallback_cat = catalog_service.search_products(
            db,
            category=detected_cat or "all",
            max_price=budget,
            sort="price_asc",
            limit=4,
        )
        matched_products = fallback_cat.items

    if focused_detail and not any(p.slug == focused_detail.slug for p in matched_products):
        focused_summary = catalog_service.search_products(
            db, q=focused_detail.slug.replace("-", " "), limit=1
        ).items
        if focused_summary:
            matched_products = [focused_summary[0], *matched_products[:3]]

    activity_steps.append(
        f"Compared {len(matched_products)} matching product(s) across Amazon, Flipkart, Myntra, Meesho & Croma"
    )

    # Build grounded comparison rows
    comparison_rows: list[CopilotComparisonRowOut] = []
    for p in matched_products[:3]:
        det = catalog_service.get_product_by_slug(db, p.slug)
        avg_90 = det.intelligence.metrics.avg90d if det else p.lowestOnlinePrice
        comparison_rows.append(
            CopilotComparisonRowOut(
                slug=p.slug,
                name=p.name,
                bestMarketplace=p.bestMarketplaceName,
                lowestPrice=p.lowestOnlinePrice,
                avg90d=avg_90,
                verdict=p.verdict,
            )
        )

    # Build deterministic grounded explanation first
    if focused_detail and any(
        kw in msg_lower for kw in ("worth", "buy", "wait", "lowest", "history", "average", "cheapest", "marketplace", "order", "purchase")
    ):
        intel = focused_detail.intelligence
        in_stock_online = [o for o in focused_detail.onlineOffers if o.inStock]
        best_online = in_stock_online[0] if in_stock_online else None
        parts = [
            f"For **{focused_detail.name}**, the Shopwell signal is **{intel.verdict.replace('_', ' ')}** "
            f"({round(intel.confidence * 100)}% confidence)."
        ]
        if best_online:
            parts.append(
                f"Lowest online offer is **{_format_inr(best_online.totalPrice)}** on **{best_online.marketplaceName}** ({best_online.deliveryEstimate})."
            )
        parts.append(
            f"Current lowest sits against a 90-day average of **{_format_inr(intel.metrics.avg90d)}** "
            f"and a 1-year low of **{_format_inr(intel.metrics.allTimeLow)}**. {intel.summary}"
        )
        deterministic_reply = " ".join(parts)
    elif budget and not matched_products:
        nearest = catalog_service.search_products(
            db, category=detected_cat or "all", sort="price_asc", limit=2
        ).items
        if nearest:
            cheapest = nearest[0]
            deterministic_reply = (
                f"There are currently no tracked {detected_cat or 'products'} in the database under **{_format_inr(budget)}**. "
                f"The closest option is **{cheapest.name}** at **{_format_inr(cheapest.lowestOnlinePrice)}** "
                f"on **{cheapest.bestMarketplaceName}**. You can set a target price alert if you'd like to track drops into your budget."
            )
            matched_products = nearest
        else:
            deterministic_reply = (
                f"No tracked items matched under **{_format_inr(budget)}** in the current catalog."
            )
    elif matched_products:
        top = matched_products[0]
        verdict_text = (
            "a strong Buy Now window"
            if top.verdict == "BUY_NOW"
            else "better to Wait if not urgent"
            if top.verdict == "WAIT"
            else "currently at a Fair Market Price"
        )
        deterministic_reply = (
            f"Based on PostgreSQL marketplace comparison data, **{top.name}** leads at **{_format_inr(top.lowestOnlinePrice)}** "
            f"on **{top.bestMarketplaceName}** ({top.savingsVsMrpPercent}% below MRP of {_format_inr(top.mrp)}). "
            f"Historical analysis indicates {verdict_text} ({round(top.confidence * 100)}% confidence)."
        )
        if len(matched_products) > 1:
            second = matched_products[1]
            deterministic_reply += (
                f" Another option is **{second.name}** starting at **{_format_inr(second.lowestOnlinePrice)}** ({second.bestMarketplaceName})."
            )
    else:
        deterministic_reply = (
            "I couldn't find an exact catalog match for that query yet. Try asking about laptops, "
            "smartphones, headphones, 4K monitors, smartwatches, or running shoes in the Shopwell catalog."
        )

    # Optional Gemini phrasing enhancement (strictly grounded in the retrieved facts)
    gemini_reply = await _try_gemini_synthesis(_build_gemini_prompt(msg, matched_products, focused_detail))
    final_reply = gemini_reply or deterministic_reply
    if gemini_reply:
        activity_steps.append("Synthesized grounded explanation via Gemini")

    confirmation: CopilotConfirmationActionOut | None = None
    target_prod = focused_detail or (
        catalog_service.get_product_by_slug(db, matched_products[0].slug)
        if matched_products
        else None
    )
    if target_prod:
        wants_order_prep = any(kw in msg_lower for kw in ("buy", "order", "purchase", "checkout"))
        if (target_prod.intelligence.verdict == "WAIT" or "alert" in msg_lower or "track" in msg_lower) and not wants_order_prep:
            suggested = round((target_prod.intelligence.metrics.predicted30dLow * 0.98) / 100) * 100
            confirmation = CopilotConfirmationActionOut(
                type="watchlist_alert",
                label=f"Confirm Watchlist Alert at {_format_inr(suggested)}",
                description=f"Save {target_prod.name} to your PostgreSQL Watchlist with a target price of {_format_inr(suggested)}.",
                productSlug=target_prod.slug,
                suggestedTargetPrice=suggested,
            )
        elif target_prod.onlineOffers:
            in_stock = [o for o in target_prod.onlineOffers if o.inStock]
            best = in_stock[0] if in_stock else target_prod.onlineOffers[0]
            action_type = "order_intent" if wants_order_prep else "merchant_handoff"
            confirmation = CopilotConfirmationActionOut(
                type=action_type,
                label=f"Prepare Order Handoff · {best.marketplaceName} ({_format_inr(best.totalPrice)})"
                if wants_order_prep
                else f"Review {best.marketplaceName} Offer ({_format_inr(best.totalPrice)})",
                description=(
                    f"Create a Human-in-the-Loop purchase summary for {best.marketplaceName} at {_format_inr(best.totalPrice)}. Nothing is purchased until you confirm."
                ),
                productSlug=target_prod.slug,
                offerId=best.id,
                merchantUrl=best.url,
                merchantName=best.marketplaceName,
            )

    return CopilotChatResponse(
        reply=final_reply,
        usedGemini=bool(gemini_reply),
        activitySteps=activity_steps,
        products=matched_products,
        comparisonRows=comparison_rows,
        confirmationAction=confirmation,
    )
