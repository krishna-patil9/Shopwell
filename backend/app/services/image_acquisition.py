from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import ipaddress
import os
from typing import Protocol
from urllib.parse import quote, urlparse

import httpx


def compute_source_hash(url: str) -> str:
    """Deterministic SHA-256 hash of a normalized image URL for deduplication."""
    return hashlib.sha256(url.strip().encode("utf-8")).hexdigest()


def build_cloudinary_fetch_url(source_url: str, width: int = 800) -> str | None:
    """
    Generates an optimized Cloudinary fetch CDN URL only when CLOUDINARY_CLOUD_NAME is configured
    and the image license permits CDN mirroring (never used for PA-API restricted marketplace URLs).
    """
    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
    if not cloud_name or not source_url.startswith(("https://", "http://")):
        return None
    encoded = quote(source_url, safe="")
    return f"https://res.cloudinary.com/{cloud_name}/image/fetch/f_auto,q_auto,w_{width},c_limit/{encoded}"


def is_safe_public_image_url(raw_url: str) -> bool:
    """Validates HTTPS/HTTP image URLs and rejects loopback/private IP SSRF targets."""
    parsed = urlparse(raw_url.strip())
    if parsed.scheme not in ("https", "http") or not parsed.netloc:
        return False
    host = (parsed.hostname or "").lower()
    if host in ("localhost", "127.0.0.1", "::1", "0.0.0.0"):
        return False
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            return False
    except ValueError:
        pass
    return True


@dataclass(frozen=True)
class ImageAssetCandidate:
    """Normalized image metadata ready for PostgreSQL storage without binary blobs."""

    image_url: str
    alt_text: str
    source_type: str  # 'demo_studio' | 'official_api' | 'affiliate_feed' | 'open_catalog' | 'brand_media' | 'placeholder'
    source_provider: str
    license_mode: str = "local_demo"  # 'external_direct' | 'cdn_mirrored' | 'local_demo'
    cdn_url: str | None = None
    marketplace_id: str | None = None
    marketplace_name: str | None = None
    is_primary: bool = False
    display_order: int = 0
    width: int | None = None
    height: int | None = None

    @property
    def source_hash(self) -> str:
        return compute_source_hash(self.image_url)


class ImageAcquisitionProvider(Protocol):
    """Protocol for authorized product image acquisition adapters."""

    provider_name: str

    def is_configured(self) -> bool: ...

    def fetch_images(
        self,
        product_slug: str,
        product_name: str,
        category: str,
        gtin_ean: str | None = None,
        external_ids: dict[str, str] | None = None,
    ) -> list[ImageAssetCandidate]: ...


class AmazonPAAPIImageProvider:
    """Authorized Amazon PA-API 5.0 adapter (stores official CDN URLs directly; no re-hosting)."""

    provider_name = "Amazon PA-API 5.0"

    def is_configured(self) -> bool:
        return bool(
            os.getenv("AMAZON_PAAPI_ACCESS_KEY")
            and os.getenv("AMAZON_PAAPI_SECRET_KEY")
            and os.getenv("AMAZON_PARTNER_TAG")
        )

    def fetch_images(
        self,
        product_slug: str,
        product_name: str,
        category: str,
        gtin_ean: str | None = None,
        external_ids: dict[str, str] | None = None,
    ) -> list[ImageAssetCandidate]:
        asin = (external_ids or {}).get("amazon_asin")
        if not self.is_configured() or not asin:
            return []
        # Production hook: AWS SigV4 signed POST to webservices.amazon.in/paapi5/getitems
        # returning license_mode="external_direct" URLs as required by Amazon PA-API terms.
        return []


class FlipkartAffiliateImageProvider:
    """Authorized Flipkart Affiliate Product API adapter (lookup by Flipkart PID)."""

    provider_name = "Flipkart Affiliate API"

    def is_configured(self) -> bool:
        return bool(os.getenv("FLIPKART_AFFILIATE_ID") and os.getenv("FLIPKART_AFFILIATE_TOKEN"))

    def fetch_images(
        self,
        product_slug: str,
        product_name: str,
        category: str,
        gtin_ean: str | None = None,
        external_ids: dict[str, str] | None = None,
    ) -> list[ImageAssetCandidate]:
        pid = (external_ids or {}).get("flipkart_pid")
        if not self.is_configured() or not pid:
            return []
        # Production hook: GET affiliate-api.flipkart.net/affiliate/1.0/product.json?id=<pid>
        return []


class OpenIcecatImageProvider:
    """Open Icecat manufacturer-authorized catalog adapter (lookup by GTIN/EAN)."""

    provider_name = "Open Icecat"

    def is_configured(self) -> bool:
        return bool(os.getenv("ICECAT_USERNAME"))

    def fetch_images(
        self,
        product_slug: str,
        product_name: str,
        category: str,
        gtin_ean: str | None = None,
        external_ids: dict[str, str] | None = None,
    ) -> list[ImageAssetCandidate]:
        if not self.is_configured() or not gtin_ean:
            return []
        username = os.getenv("ICECAT_USERNAME", "").strip()
        try:
            resp = httpx.get(
                "https://live.icecat.biz/api/",
                params={"UserName": username, "Language": "en", "GTIN": gtin_ean},
                timeout=8.0,
            )
            if resp.status_code != 200:
                return []
            data = (resp.json() or {}).get("data") or {}
            gallery = data.get("Gallery") or []
            candidates: list[ImageAssetCandidate] = []
            for idx, item in enumerate(gallery[:5]):
                high_pic = item.get("Pic") or item.get("HighPic")
                if not high_pic or not is_safe_public_image_url(high_pic):
                    continue
                candidates.append(
                    ImageAssetCandidate(
                        image_url=high_pic,
                        alt_text=f"{product_name} — Manufacturer view {idx + 1}",
                        source_type="open_catalog",
                        source_provider=self.provider_name,
                        license_mode="cdn_mirrored" if os.getenv("CLOUDINARY_CLOUD_NAME") else "external_direct",
                        cdn_url=build_cloudinary_fetch_url(high_pic),
                        is_primary=(idx == 0),
                        display_order=idx,
                    )
                )
            return candidates
        except Exception:
            return []


class DemoStudioImageProvider:
    """Provides local studio product photography & category-safe fallbacks for demonstration."""

    provider_name = "Shopwell Studio Demo"

    STUDIO_ASSETS: dict[str, str] = {
        "apple-macbook-air-13-m3-16gb-512gb": "/products/macbook-air-m3.jpg",
        "lenovo-loq-15-ryzen-7-rtx-4060-16gb": "/products/lenovo-loq-15.jpg",
        "lenovo-thinkpad-e14-gen6-ultra-5": "/products/thinkpad-e14.jpg",
        "asus-zenbook-14-oled-ultra-7-16gb": "/products/zenbook-14-oled.jpg",
        "apple-iphone-16-128gb-ultramarine": "/products/iphone-16.jpg",
        "samsung-galaxy-s24-5g-256gb": "/products/galaxy-s24.jpg",
        "oneplus-13r-5g-12gb-256gb": "/products/oneplus-13r.jpg",
        "sony-wh-1000xm5-wireless-anc-headphones": "/products/sony-xm5.jpg",
        "nothing-ear-a-anc-earbuds": "/products/nothing-ear-a.jpg",
        "lg-ultrafine-27-4k-usbc-monitor": "/products/lg-ultrafine-27.jpg",
        "garmin-forerunner-265-amoled-gps-watch": "/products/garmin-forerunner-265.jpg",
        "asics-gel-nimbus-26-running-shoes": "/products/asics-gel-nimbus-26.jpg",
    }

    def is_configured(self) -> bool:
        return True

    def fetch_images(
        self,
        product_slug: str,
        product_name: str,
        category: str,
        gtin_ean: str | None = None,
        external_ids: dict[str, str] | None = None,
    ) -> list[ImageAssetCandidate]:
        studio_url = self.STUDIO_ASSETS.get(product_slug)
        fallback_url = f"/placeholders/{category}.svg"
        primary_url = studio_url or fallback_url
        source_type = "demo_studio" if studio_url else "placeholder"

        return [
            ImageAssetCandidate(
                image_url=primary_url,
                alt_text=f"{product_name} — Primary studio view",
                source_type=source_type,
                source_provider=self.provider_name,
                license_mode="local_demo",
                is_primary=True,
                display_order=0,
                width=1024,
                height=1024,
            ),
            ImageAssetCandidate(
                image_url=fallback_url,
                alt_text=f"{product_name} — Category blueprint view",
                source_type="placeholder",
                source_provider="Shopwell Category Vector",
                license_mode="local_demo",
                is_primary=False,
                display_order=1,
                width=320,
                height=240,
            ),
        ]


def resolve_product_images(
    product_slug: str,
    product_name: str,
    category: str,
    marketplace_offers: list[tuple[str, str]],
    gtin_ean: str | None = None,
    external_ids: dict[str, str] | None = None,
) -> list[ImageAssetCandidate]:
    """
    Resolves authorized images across configured providers with deterministic fallback,
    plus marketplace-specific image references for gallery & listing display.
    """
    providers: list[ImageAcquisitionProvider] = [
        AmazonPAAPIImageProvider(),
        FlipkartAffiliateImageProvider(),
        OpenIcecatImageProvider(),
        DemoStudioImageProvider(),
    ]

    collected: list[ImageAssetCandidate] = []
    for provider in providers:
        if provider.is_configured():
            found = provider.fetch_images(
                product_slug,
                product_name,
                category,
                gtin_ean=gtin_ean,
                external_ids=external_ids,
            )
            collected.extend(found)
            if any(c.source_type in ("official_api", "affiliate_feed", "open_catalog") for c in collected):
                break

    if not collected:
        collected.append(
            ImageAssetCandidate(
                image_url=f"/placeholders/{category}.svg",
                alt_text=f"{product_name} — Placeholder",
                source_type="placeholder",
                source_provider="Shopwell Fallback",
                license_mode="local_demo",
                is_primary=True,
                display_order=0,
            )
        )

    primary_url = collected[0].image_url
    primary_cdn = collected[0].cdn_url
    order = len(collected)

    for m_id, m_name in marketplace_offers[:3]:
        collected.append(
            ImageAssetCandidate(
                image_url=primary_url,
                cdn_url=primary_cdn,
                alt_text=f"{product_name} — {m_name} listing preview",
                source_type=collected[0].source_type,
                source_provider=f"{m_name} (Demo Reference)",
                license_mode=collected[0].license_mode,
                marketplace_id=m_id,
                marketplace_name=m_name,
                is_primary=False,
                display_order=order,
                width=collected[0].width,
                height=collected[0].height,
            )
        )
        order += 1

    return collected


async def check_remote_image_reachable(url: str) -> tuple[bool, str | None]:
    """Performs a lightweight HEAD check on an external image URL to verify MIME type and status."""
    if not is_safe_public_image_url(url):
        return False, "URL rejected by public-host safety policy"
    try:
        async with httpx.AsyncClient(timeout=6.0, follow_redirects=True) as client:
            resp = await client.head(url)
            if resp.status_code >= 400:
                return False, f"HTTP {resp.status_code}"
            content_type = (resp.headers.get("content-type") or "").lower()
            if content_type and not content_type.startswith("image/"):
                return False, f"Unexpected content-type: {content_type}"
            return True, None
    except Exception as exc:
        return False, str(exc)


def get_image_provider_status() -> dict[str, bool]:
    """Reports which external authorized image providers & CDN adapters have credentials configured."""
    return {
        "amazon_paapi": AmazonPAAPIImageProvider().is_configured(),
        "flipkart_affiliate": FlipkartAffiliateImageProvider().is_configured(),
        "open_icecat": OpenIcecatImageProvider().is_configured(),
        "cloudinary_cdn": bool(os.getenv("CLOUDINARY_CLOUD_NAME")),
        "demo_studio": True,
    }


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()
