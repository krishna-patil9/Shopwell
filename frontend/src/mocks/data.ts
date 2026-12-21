import type {
  CategoryInfo,
  OnlineOffer,
  PriceForecastPoint,
  PriceHistoryPoint,
  PriceIntelligence,
  Product,
  VerdictType,
} from '@/types/domain'

export const CATEGORIES: CategoryInfo[] = [
  {
    slug: 'laptops',
    name: 'Laptops',
    description: 'Ultrabooks, creator & coding notebooks across Amazon, Flipkart & Croma',
    productCount: 4,
  },
  {
    slug: 'smartphones',
    name: 'Smartphones',
    description: '5G flagships & value smartphones with festive cycle price tracking',
    productCount: 3,
  },
  {
    slug: 'audio',
    name: 'Audio & ANC',
    description: 'Wireless headphones & ANC earbuds compared across marketplaces',
    productCount: 2,
  },
  {
    slug: 'monitors',
    name: 'Monitors',
    description: '4K USB-C creator & productivity displays',
    productCount: 1,
  },
  {
    slug: 'wearables',
    name: 'Wearables',
    description: 'GPS smartwatches & fitness wearables',
    productCount: 1,
  },
  {
    slug: 'footwear',
    name: 'Footwear & Fashion',
    description: 'Running shoes & lifestyle footwear across Myntra, Meesho & Flipkart',
    productCount: 1,
  },
]

function buildHistorySeries(
  basePrice: number,
  currentLowest: number,
  seed: number,
  verdict: VerdictType,
): { history: PriceHistoryPoint[]; forecast: PriceForecastPoint[] } {
  const history: PriceHistoryPoint[] = []
  const today = new Date('2026-12-21T00:00:00Z')
  const totalDays = 365

  for (let i = totalDays; i >= 0; i -= 3) {
    const d = new Date(today)
    d.setUTCDate(today.getUTCDate() - i)
    const progress = (totalDays - i) / totalDays
    const seasonalWave =
      Math.sin((i + seed * 17) / 21) * 0.045 + Math.cos((i + seed * 9) / 48) * 0.03
    const festiveDip = i >= 35 && i <= 65 ? -0.065 : 0
    const trend =
      verdict === 'BUY_NOW'
        ? basePrice * (1.06 - 0.08 * progress)
        : verdict === 'WAIT'
          ? basePrice * (0.97 + 0.06 * progress)
          : basePrice * (1.01 - 0.01 * progress)

    const rawOnline = Math.round((trend * (1 + seasonalWave + festiveDip)) / 100) * 100
    const minOnlinePrice = i === 0 ? currentLowest : Math.max(Math.round(basePrice * 0.78), rawOnline)
    const avgOnlinePrice = Math.round((minOnlinePrice * 1.045) / 100) * 100

    history.push({
      date: d.toISOString().slice(0, 10),
      minOnlinePrice,
      avgOnlinePrice,
    })
  }

  const forecast: PriceForecastPoint[] = []
  const startPrice = currentLowest
  const targetDelta = verdict === 'WAIT' ? -0.075 : verdict === 'BUY_NOW' ? 0.035 : -0.01

  for (let day = 3; day <= 30; day += 3) {
    const d = new Date(today)
    d.setUTCDate(today.getUTCDate() + day)
    const t = day / 30
    const predictedPrice =
      Math.round((startPrice * (1 + targetDelta * t + Math.sin(t * Math.PI) * 0.008)) / 100) * 100
    const uncertainty = Math.round((startPrice * (0.014 + 0.028 * t)) / 100) * 100

    forecast.push({
      date: d.toISOString().slice(0, 10),
      predictedPrice,
      lowerBound: predictedPrice - uncertainty,
      upperBound: predictedPrice + uncertainty,
    })
  }

  return { history, forecast }
}

function makeOffer(
  id: string,
  marketplaceId: string,
  marketplaceName: string,
  price: number,
  originalMrp: number,
  shippingCost: number,
  inStock: boolean,
  deliveryEstimate: string,
  sellerNote: string,
  url: string,
  minutesAgo: number,
): OnlineOffer {
  return {
    id,
    marketplaceId,
    marketplaceName,
    price,
    originalMrp,
    shippingCost,
    totalPrice: price + shippingCost,
    inStock,
    deliveryEstimate,
    sellerNote,
    url,
    lastUpdatedAt: new Date(Date.now() - minutesAgo * 60000).toISOString(),
  }
}

function buildIntelligence(
  basePrice: number,
  currentLowest: number,
  seed: number,
  verdict: VerdictType,
  confidence: number,
  headline: string,
  summary: string,
  rationale: string[],
  expectedChangePercent: number,
): PriceIntelligence {
  const { history, forecast } = buildHistorySeries(basePrice, currentLowest, seed, verdict)
  const prices90 = history.slice(-30).map((p) => p.minOnlinePrice)
  const prices30 = history.slice(-10).map((p) => p.minOnlinePrice)
  const allPrices = history.map((p) => p.minOnlinePrice)

  const avg30d = Math.round(prices30.reduce((a, b) => a + b, 0) / prices30.length)
  const avg90d = Math.round(prices90.reduce((a, b) => a + b, 0) / prices90.length)
  const allTimeLow = Math.min(...allPrices, currentLowest)
  const allTimeHigh = Math.max(...allPrices)
  const predicted30dLow = Math.min(...forecast.map((f) => f.predictedPrice))

  return {
    verdict,
    confidence,
    headline,
    summary,
    rationale,
    metrics: {
      currentLowest,
      avg30d,
      avg90d,
      allTimeLow,
      allTimeHigh,
      predicted30dLow,
      expectedChangePercent,
    },
    history,
    forecast,
  }
}

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'prod-macbook-air-m3',
    slug: 'apple-macbook-air-13-m3-16gb-512gb',
    name: 'Apple MacBook Air 13" M3 (16GB RAM / 512GB SSD)',
    brand: 'Apple',
    category: 'laptops',
    categoryLabel: 'Laptops',
    shortDescription: '13.6-inch Liquid Retina, Apple M3 8-core CPU, 16GB Unified Memory, 512GB SSD.',
    imageUrl: '/products/macbook-air-m3.jpg',
    mrp: 134900,
    trendingDropPercent: 15,
    featuredComparison: true,
    specs: [
      { label: 'Processor', value: 'Apple M3 (8-Core CPU / 10-Core GPU)' },
      { label: 'Memory & Storage', value: '16GB Unified / 512GB SSD' },
      { label: 'Display', value: '13.6" Liquid Retina (500 nits)' },
      { label: 'Weight', value: '1.24 kg · Fanless Aluminum' },
    ],
    onlineOffers: [
      makeOffer('mba-amz', 'amazon', 'Amazon.in', 114900, 134900, 0, true, 'Tomorrow by 9 PM', 'Clicktech Retail · GST invoice', 'https://www.amazon.in/dp/B0DEMO_MBA_M3', 18),
      makeOffer('mba-flp', 'flipkart', 'Flipkart', 116490, 134900, 0, true, '2 days', 'SuperComNet · Open-box delivery', 'https://www.flipkart.com/p/demo-mba-m3', 34),
      makeOffer('mba-crm', 'croma', 'Croma', 117900, 134900, 0, true, '1–2 days', 'Official Croma Online', 'https://www.croma.com/p/demo-mba-m3', 45),
      makeOffer('mba-rel', 'reliance', 'Reliance Digital', 118990, 134900, 0, true, '2–3 days', 'ResQ Warranty Eligible', 'https://www.reliancedigital.in/p/demo-mba-m3', 62),
      makeOffer('mba-cliq', 'tatacliq', 'Tata CLiQ', 120500, 134900, 0, true, '3 days', 'Authorized Apple Seller', 'https://www.tatacliq.com/p/demo-mba-m3', 90),
    ],
    intelligence: buildIntelligence(
      121000,
      114900,
      1,
      'BUY_NOW',
      0.86,
      'Strong Buy Window — Near 1-Year Low',
      'Current lowest online price on Amazon.in sits 5.1% below its 90-day average across tracked Indian marketplaces.',
      [
        'Currently ₹6,100 below the 90-day average across Amazon, Flipkart, and Croma.',
        'Historical data shows post-December pricing rebounds by 3–4% once year-end inventory clears.',
        '₹1,590 cheaper on Amazon.in compared to the next lowest marketplace listing.',
      ],
      3.5,
    ),
  },
  {
    id: 'prod-lenovo-loq-rtx4060',
    slug: 'lenovo-loq-15-ryzen-7-rtx-4060-16gb',
    name: 'Lenovo LOQ 15 (Ryzen 7 7435HS / RTX 4060 / 24GB / 512GB)',
    brand: 'Lenovo',
    category: 'laptops',
    categoryLabel: 'Laptops',
    shortDescription: '15.6" FHD 144Hz 100% sRGB performance laptop with RTX 4060 8GB graphics.',
    imageUrl: '/products/lenovo-loq-15.jpg',
    mrp: 109990,
    trendingDropPercent: 22,
    featuredComparison: true,
    specs: [
      { label: 'Processor', value: 'AMD Ryzen 7 7435HS' },
      { label: 'Graphics', value: 'NVIDIA GeForce RTX 4060 8GB (105W)' },
      { label: 'Display', value: '15.6" IPS 144Hz · 100% sRGB' },
      { label: 'Memory & Storage', value: '24GB DDR5 / 512GB Gen4 SSD' },
    ],
    onlineOffers: [
      makeOffer('loq-flp', 'flipkart', 'Flipkart', 85990, 109990, 0, true, 'Tomorrow', 'SVPeripherals · 7-day replacement', 'https://www.flipkart.com/p/demo-lenovo-loq', 24),
      makeOffer('loq-amz', 'amazon', 'Amazon.in', 87490, 109990, 0, true, '2 days', 'Clicktech Retail', 'https://www.amazon.in/dp/B0DEMO_LOQ15', 30),
      makeOffer('loq-vjy', 'vijaysales', 'Vijay Sales', 89990, 109990, 0, true, '2–4 days', 'Brand Warranty Included', 'https://www.vijaysales.com/p/demo-lenovo-loq', 75),
      makeOffer('loq-crm', 'croma', 'Croma', 91490, 109990, 0, false, 'Out of stock', 'Notify me when back in stock', 'https://www.croma.com/p/demo-lenovo-loq', 110),
    ],
    intelligence: buildIntelligence(
      89000,
      85990,
      2,
      'BUY_NOW',
      0.82,
      'Good Time to Buy — Below 30-Day Median',
      'Flipkart currently leads at ₹85,990, matching the lowest band seen across online marketplaces in 6 months.',
      [
        'RTX 4060 laptops in this tier rarely dip below ₹84,990 outside major sale events.',
        '24GB DDR5 configuration saves an extra ₹3,200 memory upgrade cost.',
      ],
      2.2,
    ),
  },
  {
    id: 'prod-thinkpad-e14',
    slug: 'lenovo-thinkpad-e14-gen6-ultra-5',
    name: 'Lenovo ThinkPad E14 Gen 6 (Intel Core Ultra 5 / 16GB / 512GB)',
    brand: 'Lenovo',
    category: 'laptops',
    categoryLabel: 'Laptops',
    shortDescription: '14" WUXGA anti-glare business ultrabook with spill-resistant keyboard & aluminum chassis.',
    imageUrl: '/products/thinkpad-e14.jpg',
    mrp: 88900,
    specs: [
      { label: 'Processor', value: 'Intel Core Ultra 5 125U' },
      { label: 'Memory & Storage', value: '16GB DDR5 / 512GB NVMe' },
      { label: 'Display', value: '14" WUXGA (1920×1200) Anti-Glare' },
      { label: 'Ports', value: 'Thunderbolt 4, USB-C, RJ-45, HDMI 2.1' },
    ],
    onlineOffers: [
      makeOffer('tp-amz', 'amazon', 'Amazon.in', 72490, 88900, 0, true, '2 days', 'Authorized Business Partner', 'https://www.amazon.in/dp/B0DEMO_THINKPAD', 41),
      makeOffer('tp-flp', 'flipkart', 'Flipkart', 73990, 88900, 0, true, '3 days', 'GST B2B Invoice Eligible', 'https://www.flipkart.com/p/demo-thinkpad-e14', 58),
      makeOffer('tp-rel', 'reliance', 'Reliance Digital', 74990, 88900, 0, true, '3–4 days', '1-Yr Premier Support', 'https://www.reliancedigital.in/p/demo-thinkpad-e14', 95),
    ],
    intelligence: buildIntelligence(
      68500,
      72490,
      3,
      'WAIT',
      0.77,
      'Wait Recommended — Above 90-Day Baseline',
      'Current online pricing is ~6% higher than November clearance levels. Forecast points to a drop within 2–3 weeks.',
      [
        'Current lowest (₹72,490) sits ₹4,200 above the 90-day moving average.',
        'Business laptops typically see end-of-month promotional rebates online.',
        'Estimated 5–8% downward correction window in the next 21 days.',
      ],
      -6.8,
    ),
  },
  {
    id: 'prod-asus-zenbook-14-oled',
    slug: 'asus-zenbook-14-oled-ultra-7-16gb',
    name: 'ASUS Zenbook 14 OLED (Core Ultra 7 / 16GB / 1TB SSD)',
    brand: 'ASUS',
    category: 'laptops',
    categoryLabel: 'Laptops',
    shortDescription: '1.2 kg slim EVO ultrabook with 3K 120Hz Lumina OLED panel & 75Wh battery.',
    imageUrl: '/products/zenbook-14-oled.jpg',
    mrp: 124990,
    specs: [
      { label: 'Processor', value: 'Intel Core Ultra 7 155H' },
      { label: 'Display', value: '14" 3K (2880×1800) 120Hz OLED' },
      { label: 'Memory & Storage', value: '16GB LPDDR5X / 1TB PCIe 4.0' },
      { label: 'Battery', value: '75Wh · USB-C Easy Charge' },
    ],
    onlineOffers: [
      makeOffer('zb-amz', 'amazon', 'Amazon.in', 102990, 124990, 0, true, 'Tomorrow', 'ASUS Official Storefront', 'https://www.amazon.in/dp/B0DEMO_ZENBOOK', 14),
      makeOffer('zb-crm', 'croma', 'Croma', 104990, 124990, 0, true, '1–2 days', 'Official Croma Online', 'https://www.croma.com/p/demo-zenbook-14', 33),
      makeOffer('zb-flp', 'flipkart', 'Flipkart', 105490, 124990, 0, true, '2 days', 'RetailNet', 'https://www.flipkart.com/p/demo-zenbook-14', 51),
      makeOffer('zb-vjy', 'vijaysales', 'Vijay Sales', 105990, 124990, 0, true, '2 days', 'Brand Warranty', 'https://www.vijaysales.com/p/demo-zenbook-14', 72),
    ],
    intelligence: buildIntelligence(
      102000,
      102990,
      4,
      'NEUTRAL',
      0.72,
      'Fair Market Price — Stable Band',
      'Prices across Amazon, Croma, and Flipkart are tightly clustered within 2% of the 90-day average.',
      [
        'Low historical volatility (±2.4%) over the past 60 days.',
        'Reasonable to purchase anytime; no strong short-term spike or drop signal.',
      ],
      -1.2,
    ),
  },
  {
    id: 'prod-iphone-16-128',
    slug: 'apple-iphone-16-128gb-ultramarine',
    name: 'Apple iPhone 16 (128GB) — Ultramarine',
    brand: 'Apple',
    category: 'smartphones',
    categoryLabel: 'Smartphones',
    shortDescription: '6.1" Super Retina XDR OLED, A18 chip, 48MP Fusion camera, Camera Control.',
    imageUrl: '/products/iphone-16.jpg',
    mrp: 79900,
    trendingDropPercent: 10,
    featuredComparison: true,
    specs: [
      { label: 'Chipset', value: 'Apple A18 (3nm)' },
      { label: 'Display', value: '6.1" Super Retina XDR OLED' },
      { label: 'Camera', value: '48MP Fusion + 12MP Ultra Wide' },
      { label: 'Connectivity', value: '5G, Wi-Fi 7, USB-C' },
    ],
    onlineOffers: [
      makeOffer('ip16-flp', 'flipkart', 'Flipkart', 71999, 79900, 0, true, 'Tomorrow', 'SuperComNet · Open-box check', 'https://www.flipkart.com/p/demo-iphone-16', 11),
      makeOffer('ip16-amz', 'amazon', 'Amazon.in', 72900, 79900, 0, true, 'Tomorrow', 'Clicktech Retail', 'https://www.amazon.in/dp/B0DEMO_IPHONE16', 19),
      makeOffer('ip16-crm', 'croma', 'Croma', 73490, 79900, 0, true, '1–2 days', 'Authorized Apple Reseller', 'https://www.croma.com/p/demo-iphone-16', 29),
      makeOffer('ip16-rel', 'reliance', 'Reliance Digital', 73900, 79900, 0, true, '1–2 days', 'Standard Delivery', 'https://www.reliancedigital.in/p/demo-iphone-16', 44),
      makeOffer('ip16-vjy', 'vijaysales', 'Vijay Sales', 73490, 79900, 0, true, '2 days', 'GST Invoice', 'https://www.vijaysales.com/p/demo-iphone-16', 65),
    ],
    intelligence: buildIntelligence(
      75500,
      71999,
      5,
      'BUY_NOW',
      0.84,
      'Strong Value — ₹7,901 Below MRP',
      'Flipkart currently matches festive-level instant discounts without requiring co-branded credit cards.',
      [
        'Priced ₹3,500 below the 90-day average across Indian marketplaces.',
        'Historically stabilizes near ₹73,900–₹74,900 between major sale events.',
      ],
      2.6,
    ),
  },
  {
    id: 'prod-galaxy-s24-256',
    slug: 'samsung-galaxy-s24-5g-256gb',
    name: 'Samsung Galaxy S24 5G (8GB / 256GB)',
    brand: 'Samsung',
    category: 'smartphones',
    categoryLabel: 'Smartphones',
    shortDescription: '6.2" Dynamic AMOLED 2X 120Hz compact flagship with Galaxy AI & 7 years of updates.',
    imageUrl: '/products/galaxy-s24.jpg',
    mrp: 79999,
    trendingDropPercent: 22,
    specs: [
      { label: 'Display', value: '6.2" LTPO AMOLED 2X (1–120Hz)' },
      { label: 'Storage', value: '256GB UFS 4.0 · 8GB RAM' },
      { label: 'Camera', value: '50MP OIS + 10MP 3x Telephoto + 12MP UW' },
      { label: 'Support', value: '7 Years OS & Security Updates' },
    ],
    onlineOffers: [
      makeOffer('s24-amz', 'amazon', 'Amazon.in', 62499, 79999, 0, true, 'Tomorrow', 'Darshita Etel · Brand Warranty', 'https://www.amazon.in/dp/B0DEMO_GALAXY_S24', 16),
      makeOffer('s24-flp', 'flipkart', 'Flipkart', 63999, 79999, 0, true, '2 days', 'Authorized Samsung Seller', 'https://www.flipkart.com/p/demo-galaxy-s24', 28),
      makeOffer('s24-rel', 'reliance', 'Reliance Digital', 64999, 79999, 0, true, '2 days', 'Brand Warranty', 'https://www.reliancedigital.in/p/demo-galaxy-s24', 47),
      makeOffer('s24-crm', 'croma', 'Croma', 64999, 79999, 0, true, '2 days', 'Croma Online', 'https://www.croma.com/p/demo-galaxy-s24', 63),
    ],
    intelligence: buildIntelligence(
      64000,
      62499,
      6,
      'WAIT',
      0.79,
      'Wait 2–3 Weeks — Successor Cycle Pressure',
      'Even after recent cuts, next-gen flagship announcements historically trigger another 6–9% online clearance drop.',
      [
        'Observed downward slope of ~₹1,400/month over the last 60 days.',
        'Online marketplaces typically bundle extra instant discounts near new-generation launches.',
      ],
      -7.4,
    ),
  },
  {
    id: 'prod-oneplus-13r-256',
    slug: 'oneplus-13r-5g-12gb-256gb',
    name: 'OnePlus 13R 5G (12GB RAM / 256GB)',
    brand: 'OnePlus',
    category: 'smartphones',
    categoryLabel: 'Smartphones',
    shortDescription: 'Snapdragon 8 Gen 3, 6000mAh silicon-carbon battery, 1.5K ProXDR 120Hz display.',
    imageUrl: '/products/oneplus-13r.jpg',
    mrp: 44999,
    specs: [
      { label: 'Processor', value: 'Qualcomm Snapdragon 8 Gen 3' },
      { label: 'Battery', value: '6000mAh · 80W SUPERVOOC' },
      { label: 'Display', value: '6.78" 1.5K LTPO AMOLED 120Hz' },
      { label: 'Memory', value: '12GB LPDDR5X / 256GB UFS 4.0' },
    ],
    onlineOffers: [
      makeOffer('op13r-amz', 'amazon', 'Amazon.in', 39999, 44999, 0, true, 'Tomorrow', 'Amazon Authorized Partner', 'https://www.amazon.in/dp/B0DEMO_ONEPLUS13R', 22),
      makeOffer('op13r-crm', 'croma', 'Croma', 40999, 44999, 0, true, '1–2 days', 'Official Retail Partner', 'https://www.croma.com/p/demo-oneplus-13r', 38),
      makeOffer('op13r-rel', 'reliance', 'Reliance Digital', 40999, 44999, 0, true, '2 days', 'GST Billing', 'https://www.reliancedigital.in/p/demo-oneplus-13r', 52),
    ],
    intelligence: buildIntelligence(
      41500,
      39999,
      7,
      'BUY_NOW',
      0.83,
      'Lowest Tracked Online Price',
      'Priced cleanly at ₹39,999 on Amazon.in with ₹1,000 savings over competing online portals.',
      [
        'Matches all-time low tracked across major Indian online marketplaces.',
        'High stock availability with next-day delivery.',
      ],
      1.8,
    ),
  },
  {
    id: 'prod-sony-wh1000xm5',
    slug: 'sony-wh-1000xm5-wireless-anc-headphones',
    name: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
    brand: 'Sony',
    category: 'audio',
    categoryLabel: 'Audio & ANC',
    shortDescription: 'Dual-processor active noise cancellation, 30-hour battery, multipoint Bluetooth 5.2.',
    imageUrl: '/products/sony-xm5.jpg',
    mrp: 34990,
    trendingDropPercent: 29,
    featuredComparison: true,
    specs: [
      { label: 'Noise Cancellation', value: '8 Microphones · Auto NC Optimizer' },
      { label: 'Battery Life', value: 'Up to 30 Hours (ANC On)' },
      { label: 'Connectivity', value: 'Multipoint Bluetooth 5.2 · LDAC' },
      { label: 'Weight', value: '250g · Soft Fit Leather' },
    ],
    onlineOffers: [
      makeOffer('xm5-flp', 'flipkart', 'Flipkart', 24990, 34990, 0, true, 'Tomorrow', 'RetailNet · Brand Warranty', 'https://www.flipkart.com/p/demo-sony-xm5', 12),
      makeOffer('xm5-amz', 'amazon', 'Amazon.in', 25490, 34990, 0, true, 'Tomorrow', 'Clicktech Retail', 'https://www.amazon.in/dp/B0DEMO_SONYXM5', 19),
      makeOffer('xm5-cliq', 'tatacliq', 'Tata CLiQ', 26990, 34990, 0, true, '2–3 days', 'Sony Center Partner', 'https://www.tatacliq.com/p/demo-sony-xm5', 49),
      makeOffer('xm5-crm', 'croma', 'Croma', 27490, 34990, 0, true, '1–2 days', 'Croma Audio Zone', 'https://www.croma.com/p/demo-sony-xm5', 61),
    ],
    intelligence: buildIntelligence(
      27500,
      24990,
      8,
      'BUY_NOW',
      0.89,
      'All-Time Low Territory — High Confidence Buy',
      'At ₹24,990 on Flipkart, the XM5 sits ₹2,910 below its 90-day average and near historical flash-sale lows.',
      [
        '90-day average is ₹27,900; current price sits in the bottom 8% of annual observations.',
        'Flipkart currently undercuts Tata CLiQ and Croma by ₹2,000–₹2,500.',
      ],
      4.1,
    ),
  },
  {
    id: 'prod-nothing-ear-a',
    slug: 'nothing-ear-a-anc-earbuds',
    name: 'Nothing Ear (a) Wireless ANC Earbuds (45dB)',
    brand: 'Nothing',
    category: 'audio',
    categoryLabel: 'Audio & ANC',
    shortDescription: '45dB Smart Active Noise Cancellation, Hi-Res LDAC, 42.5h total playback.',
    imageUrl: '/products/nothing-ear-a.jpg',
    mrp: 9999,
    specs: [
      { label: 'ANC', value: 'Up to 45dB Adaptive ANC' },
      { label: 'Driver', value: '11mm Dynamic Driver · LDAC' },
      { label: 'Battery', value: '42.5 hrs with Case' },
      { label: 'Protection', value: 'IP54 Water & Dust Resistant' },
    ],
    onlineOffers: [
      makeOffer('nea-flp', 'flipkart', 'Flipkart', 5999, 9999, 0, true, 'Tomorrow', 'Exclusive Launch Partner', 'https://www.flipkart.com/p/demo-nothing-ear-a', 20),
      makeOffer('nea-meesho', 'meesho', 'Meesho Mall', 6199, 9999, 0, true, '3–4 days', 'Meesho Mall Verified Brand', 'https://www.meesho.com/p/demo-nothing-ear-a', 82),
      makeOffer('nea-myntra', 'myntra', 'Myntra', 6299, 9999, 0, true, '2 days', 'Tech & Lifestyle Store', 'https://www.myntra.com/p/demo-nothing-ear-a', 35),
      makeOffer('nea-amz', 'amazon', 'Amazon.in', 6499, 9999, 0, true, '2–3 days', 'Third-Party Reseller', 'https://www.amazon.in/dp/B0DEMO_NOTHING_EARA', 68),
    ],
    intelligence: buildIntelligence(
      6500,
      5999,
      9,
      'NEUTRAL',
      0.74,
      'Steady Pricing — Minor Fluctuations Only',
      'Available between ₹5,999 and ₹6,499 across Flipkart, Meesho Mall, Myntra, and Amazon with minimal seasonal swings.',
      [
        'Tracks within ₹300 of its 60-day median.',
        'Flipkart leads online at ₹5,999 with next-day delivery.',
      ],
      -1.5,
    ),
  },
  {
    id: 'prod-lg-27up850n-monitor',
    slug: 'lg-ultrafine-27-4k-usbc-monitor',
    name: 'LG UltraFine 27" 4K UHD IPS Monitor (USB-C 90W PD)',
    brand: 'LG',
    category: 'monitors',
    categoryLabel: 'Monitors',
    shortDescription: '27" 4K UHD (3840×2160) VESA DisplayHDR 400, 95% DCI-P3, single-cable USB-C 90W.',
    imageUrl: '/products/lg-ultrafine-27.jpg',
    mrp: 45000,
    trendingDropPercent: 30,
    specs: [
      { label: 'Resolution', value: '3840×2160 (4K UHD) IPS' },
      { label: 'Color', value: '95% DCI-P3 · Factory Calibrated' },
      { label: 'Power Delivery', value: 'USB-C 90W + 2× HDMI + DP' },
      { label: 'Stand', value: 'Height, Pivot & Tilt Adjustable' },
    ],
    onlineOffers: [
      makeOffer('lg27-amz', 'amazon', 'Amazon.in', 31490, 45000, 0, true, '2 days', 'Clicktech Retail', 'https://www.amazon.in/dp/B0DEMO_LG27UP850', 25),
      makeOffer('lg27-flp', 'flipkart', 'Flipkart', 32490, 45000, 0, true, '3 days', 'RetailNet', 'https://www.flipkart.com/p/demo-lg-27up850', 44),
      makeOffer('lg27-vjy', 'vijaysales', 'Vijay Sales', 33990, 45000, 0, true, '3–4 days', 'LG Brand Warranty', 'https://www.vijaysales.com/p/demo-lg-27up850', 91),
    ],
    intelligence: buildIntelligence(
      33200,
      31490,
      10,
      'BUY_NOW',
      0.82,
      'Strong Deal for Creator & MacBook Setups',
      'Amazon.in (₹31,490) sits ₹3,000 below the 90-day average across Indian electronics portals.',
      [
        '4K 90W USB-C monitors rarely stay under ₹31,500 for more than 10–14 days.',
        '₹2,500 cheaper on Amazon.in than Vijay Sales.',
      ],
      3.8,
    ),
  },
  {
    id: 'prod-garmin-forerunner-265',
    slug: 'garmin-forerunner-265-amoled-gps-watch',
    name: 'Garmin Forerunner 265 AMOLED GPS Running Smartwatch',
    brand: 'Garmin',
    category: 'wearables',
    categoryLabel: 'Wearables',
    shortDescription: 'Dual-band GPS, bright 1.3" AMOLED display, Training Readiness & 13-day battery.',
    imageUrl: '/products/garmin-forerunner-265.jpg',
    mrp: 50490,
    specs: [
      { label: 'Display', value: '1.3" AMOLED Touchscreen + 5 Buttons' },
      { label: 'GPS', value: 'SatIQ Multi-Band GNSS' },
      { label: 'Battery', value: 'Up to 13 Days (Smartwatch Mode)' },
      { label: 'Sensors', value: 'Elevate v4 HR, Pulse Ox, HRV' },
    ],
    onlineOffers: [
      makeOffer('g265-amz', 'amazon', 'Amazon.in', 42990, 50490, 0, true, '2 days', 'Garmin India Authorized', 'https://www.amazon.in/dp/B0DEMO_GARMIN265', 37),
      makeOffer('g265-cliq', 'tatacliq', 'Tata CLiQ', 43990, 50490, 0, true, '3 days', 'Official Distributor', 'https://www.tatacliq.com/p/demo-garmin-265', 60),
      makeOffer('g265-flp', 'flipkart', 'Flipkart', 44490, 50490, 0, true, '3 days', 'SuperComNet', 'https://www.flipkart.com/p/demo-garmin-265', 77),
    ],
    intelligence: buildIntelligence(
      40500,
      42990,
      11,
      'WAIT',
      0.75,
      'Wait — Currently Above Seasonal Sale Offers',
      'Price has crept back toward ₹43,000 after recent promos. Forecast shows a likely dip toward ₹39,500.',
      [
        '90-day low was ₹38,990 during October sales.',
        'Expect a 6–8% drop in the next 3 weeks based on seasonal fitness retail cycles.',
      ],
      -6.5,
    ),
  },
  {
    id: 'prod-asics-nimbus-26',
    slug: 'asics-gel-nimbus-26-running-shoes',
    name: 'ASICS GEL-Nimbus 26 Men’s Running Shoes',
    brand: 'ASICS',
    category: 'footwear',
    categoryLabel: 'Footwear & Fashion',
    shortDescription: 'Max-cushion neutral road runner with FF BLAST PLUS ECO & Hybrid ASICSGRIP outsole.',
    imageUrl: '/products/asics-gel-nimbus-26.jpg',
    mrp: 16999,
    trendingDropPercent: 32,
    featuredComparison: true,
    specs: [
      { label: 'Cushioning', value: 'FF BLAST PLUS ECO + PureGEL' },
      { label: 'Outsole', value: 'Hybrid ASICSGRIP Rubber' },
      { label: 'Drop / Weight', value: '8mm Drop · 304g' },
      { label: 'Fit', value: 'Engineered Knit Upper (Neutral)' },
    ],
    onlineOffers: [
      makeOffer('nim-myntra', 'myntra', 'Myntra', 11499, 16999, 0, true, '2 days', 'ASICS India Official · Easy Size Exchange', 'https://www.myntra.com/p/demo-asics-nimbus-26', 15),
      makeOffer('nim-meesho', 'meesho', 'Meesho Mall', 11799, 16999, 99, true, '4 days', 'Meesho Mall Partner · ₹99 shipping', 'https://www.meesho.com/p/demo-asics-nimbus-26', 54),
      makeOffer('nim-flp', 'flipkart', 'Flipkart', 11899, 16999, 0, true, '2–3 days', 'HSAtlastradeFashion', 'https://www.flipkart.com/p/demo-asics-nimbus-26', 26),
      makeOffer('nim-cliq', 'tatacliq', 'Tata CLiQ', 12299, 16999, 0, true, '3 days', 'Tata CLiQ Fashion', 'https://www.tatacliq.com/p/demo-asics-nimbus-26', 70),
      makeOffer('nim-amz', 'amazon', 'Amazon.in', 12499, 16999, 0, true, '2 days', 'Cocoblu Retail', 'https://www.amazon.in/dp/B0DEMO_ASICS26', 42),
    ],
    intelligence: buildIntelligence(
      13200,
      11499,
      12,
      'BUY_NOW',
      0.87,
      '32% Below MRP — Best Window on Myntra',
      'Myntra leads online at ₹11,499 with free delivery and easy size exchange—₹1,000 below Amazon.in.',
      [
        'Popular UK 8–10 sizes tend to sell out quickly below ₹12,000.',
        'Myntra is ₹399–₹1,000 cheaper than Flipkart, Meesho Mall, and Amazon.in.',
      ],
      5.2,
    ),
  },
]
