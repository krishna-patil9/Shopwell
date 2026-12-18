import type {
  CategoryInfo,
  LocationArea,
  OnlineOffer,
  PhysicalStoreOffer,
  PriceForecastPoint,
  PriceHistoryPoint,
  PriceIntelligence,
  Product,
  VerdictType,
} from '@/types/domain'

export const DEMO_LOCATIONS: LocationArea[] = [
  { id: 'blr', city: 'Bengaluru', locality: 'Koramangala / SP Road', pincode: '560034', state: 'Karnataka' },
  { id: 'bom', city: 'Mumbai', locality: 'Lamington Rd / Bandra', pincode: '400007', state: 'Maharashtra' },
  { id: 'del', city: 'Delhi NCR', locality: 'Nehru Place / Saket', pincode: '110019', state: 'Delhi' },
  { id: 'hyd', city: 'Hyderabad', locality: 'Madhapur / CTC', pincode: '500081', state: 'Telangana' },
  { id: 'pnq', city: 'Pune', locality: 'Deccan / Tilak Road', pincode: '411004', state: 'Maharashtra' },
  { id: 'maa', city: 'Chennai', locality: 'T. Nagar / Ritchie St', pincode: '600017', state: 'Tamil Nadu' },
]

export const CATEGORIES: CategoryInfo[] = [
  {
    slug: 'laptops',
    name: 'Laptops',
    description: 'Ultrabooks, creator & coding notebooks across online & local tech hubs',
    productCount: 4,
  },
  {
    slug: 'smartphones',
    name: 'Smartphones',
    description: '5G flagships & value mid-rangers with festival cycle tracking',
    productCount: 3,
  },
  {
    slug: 'audio',
    name: 'Audio & ANC',
    description: 'Wireless headphones, earbuds & studio monitors',
    productCount: 2,
  },
  {
    slug: 'monitors',
    name: 'Monitors',
    description: '4K USB-C & high-refresh displays',
    productCount: 1,
  },
  {
    slug: 'wearables',
    name: 'Wearables',
    description: 'Smartwatches & fitness bands',
    productCount: 1,
  },
  {
    slug: 'footwear',
    name: 'Footwear & Lifestyle',
    description: 'Running shoes & everyday sneakers across Myntra, Meesho & retail outlets',
    productCount: 1,
  },
]

function buildHistorySeries(
  basePrice: number,
  currentLowest: number,
  minOfflineBase: number,
  seed: number,
  verdict: VerdictType,
): { history: PriceHistoryPoint[]; forecast: PriceForecastPoint[] } {
  const history: PriceHistoryPoint[] = []
  const today = new Date('2026-12-07T00:00:00Z')
  const totalDays = 365

  for (let i = totalDays; i >= 0; i -= 3) {
    const d = new Date(today)
    d.setUTCDate(today.getUTCDate() - i)
    const progress = (totalDays - i) / totalDays
    const seasonalWave =
      Math.sin((i + seed * 17) / 21) * 0.045 +
      Math.cos((i + seed * 9) / 48) * 0.03
    // Simulate typical Indian festive dip around ~45-60 days prior (Oct/Nov)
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
    const minOfflinePrice =
      i === 0
        ? minOfflineBase
        : Math.round((minOnlinePrice * (0.995 + ((seed % 3) * 0.012))) / 100) * 100

    history.push({
      date: d.toISOString().slice(0, 10),
      minOnlinePrice,
      avgOnlinePrice,
      minOfflinePrice,
    })
  }

  const forecast: PriceForecastPoint[] = []
  const startPrice = currentLowest
  const targetDelta =
    verdict === 'WAIT' ? -0.075 : verdict === 'BUY_NOW' ? 0.035 : -0.01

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

function makeOnlineOffer(
  id: string,
  marketplaceId: string,
  marketplaceName: string,
  marketplaceType: 'marketplace' | 'retail_chain_online',
  price: number,
  originalMrp: number,
  shippingCost: number,
  inStock: boolean,
  deliveryEstimate: string,
  sellerNote: string,
  minutesAgo: number,
): OnlineOffer {
  const ts = new Date(Date.now() - minutesAgo * 60000).toISOString()
  return {
    id,
    marketplaceId,
    marketplaceName,
    marketplaceType,
    price,
    originalMrp,
    shippingCost,
    totalPrice: price + shippingCost,
    inStock,
    deliveryEstimate,
    sellerNote,
    url: `https://example.com/demo-offer/${marketplaceId}/${id}`,
    lastUpdatedAt: ts,
  }
}

interface CityStoreSeed {
  cityId: string
  chainA: { name: string; locality: string; pincode: string; address: string; distanceKm: number; phone: string }
  chainB: { name: string; locality: string; pincode: string; address: string; distanceKm: number; phone: string }
  localShop: { name: string; locality: string; pincode: string; address: string; distanceKm: number; phone: string }
}

const CITY_STORE_TEMPLATES: CityStoreSeed[] = [
  {
    cityId: 'blr',
    chainA: {
      name: 'Croma — Koramangala 80ft Rd',
      locality: 'Koramangala 4th Block',
      pincode: '560034',
      address: 'No. 412, 80 Feet Road, Koramangala, Bengaluru',
      distanceKm: 1.4,
      phone: '+91 80 4120 3400',
    },
    chainB: {
      name: 'Reliance Digital — Indiranagar 100ft Rd',
      locality: 'Indiranagar',
      pincode: '560038',
      address: '718, 100 Feet Road, HAL 2nd Stage, Bengaluru',
      distanceKm: 4.2,
      phone: '+91 80 4155 8920',
    },
    localShop: {
      name: 'SP Road Digital World',
      locality: 'SP Road',
      pincode: '560002',
      address: 'Shop 19, Sadar Patrappa Rd Electronics Market, Bengaluru',
      distanceKm: 6.1,
      phone: '+91 98450 22190',
    },
  },
  {
    cityId: 'bom',
    chainA: {
      name: 'Vijay Sales — Prabhadevi',
      locality: 'Prabhadevi',
      pincode: '400025',
      address: 'Veer Savarkar Marg, Prabhadevi, Mumbai',
      distanceKm: 2.3,
      phone: '+91 22 4099 1100',
    },
    chainB: {
      name: 'Croma — Phoenix Palladium Lower Parel',
      locality: 'Lower Parel',
      pincode: '400013',
      address: 'High Street Phoenix, Senapati Bapat Marg, Mumbai',
      distanceKm: 3.1,
      phone: '+91 22 4300 7788',
    },
    localShop: {
      name: 'Lamington Tech Point',
      locality: 'Lamington Road',
      pincode: '400007',
      address: '14, Tara Temple Lane, Lamington Road, Grant Road East, Mumbai',
      distanceKm: 1.8,
      phone: '+91 98201 44512',
    },
  },
  {
    cityId: 'del',
    chainA: {
      name: 'Croma — Select Citywalk Saket',
      locality: 'Saket',
      pincode: '110017',
      address: 'Ground Floor, Select Citywalk, Saket, New Delhi',
      distanceKm: 3.4,
      phone: '+91 11 4055 2200',
    },
    chainB: {
      name: 'Reliance Digital — South Extension II',
      locality: 'South Extension',
      pincode: '110049',
      address: 'M-18, South Extension Part II, New Delhi',
      distanceKm: 4.9,
      phone: '+91 11 4164 8900',
    },
    localShop: {
      name: 'Nehru Place Micro Systems',
      locality: 'Nehru Place',
      pincode: '110019',
      address: '104, Bajaj House, Nehru Place, New Delhi',
      distanceKm: 0.9,
      phone: '+91 98110 73420',
    },
  },
  {
    cityId: 'hyd',
    chainA: {
      name: 'Reliance Digital — Inorbit Mall Madhapur',
      locality: 'Madhapur',
      pincode: '500081',
      address: 'Inorbit Mall Rd, HITEC City, Madhapur, Hyderabad',
      distanceKm: 1.7,
      phone: '+91 40 4011 5544',
    },
    chainB: {
      name: 'Croma — Jubilee Hills Rd 36',
      locality: 'Jubilee Hills',
      pincode: '500033',
      address: 'Plot 512, Road No. 36, Jubilee Hills, Hyderabad',
      distanceKm: 3.8,
      phone: '+91 40 4020 9911',
    },
    localShop: {
      name: 'CTC Parklane Compute Hub',
      locality: 'Secunderabad CTC',
      pincode: '500003',
      address: 'Shop 22, Chenoy Trade Centre, Parklane, Secunderabad',
      distanceKm: 8.4,
      phone: '+91 98480 61234',
    },
  },
  {
    cityId: 'pnq',
    chainA: {
      name: 'Croma — JM Road Deccan',
      locality: 'Deccan Gymkhana',
      pincode: '411004',
      address: 'Jangli Maharaj Rd, Deccan Gymkhana, Pune',
      distanceKm: 1.2,
      phone: '+91 20 4122 3300',
    },
    chainB: {
      name: 'Vijay Sales — Shivajinagar',
      locality: 'Shivajinagar',
      pincode: '411005',
      address: 'University Road, Shivajinagar, Pune',
      distanceKm: 2.6,
      phone: '+91 20 4100 8822',
    },
    localShop: {
      name: 'Tilak Road Gadget Corner',
      locality: 'Tilak Road',
      pincode: '411030',
      address: 'Shop 8, Abhinav Complex, Tilak Road, Pune',
      distanceKm: 2.1,
      phone: '+91 98220 51908',
    },
  },
  {
    cityId: 'maa',
    chainA: {
      name: 'Croma — T. Nagar Pondy Bazaar',
      locality: 'T. Nagar',
      pincode: '600017',
      address: 'Sir Thyagaraya Rd, Pondy Bazaar, T. Nagar, Chennai',
      distanceKm: 1.1,
      phone: '+91 44 4211 7700',
    },
    chainB: {
      name: 'Reliance Digital — Express Avenue',
      locality: 'Royapettah',
      pincode: '600014',
      address: 'Whites Road, Express Avenue Mall, Chennai',
      distanceKm: 3.5,
      phone: '+91 44 4300 5511',
    },
    localShop: {
      name: 'Ritchie Street Precision Electronics',
      locality: 'Ritchie Street',
      pincode: '600002',
      address: '45, Narasingapuram St, Ritchie Street, Chennai',
      distanceKm: 4.8,
      phone: '+91 98400 77812',
    },
  },
]

function buildCityPhysicalOffers(
  productKey: string,
  mrp: number,
  baseOfflinePrice: number,
  localDiscountOffset: number,
  isFashion = false,
): PhysicalStoreOffer[] {
  const offers: PhysicalStoreOffer[] = []

  CITY_STORE_TEMPLATES.forEach((tpl, idx) => {
    const cityMeta = DEMO_LOCATIONS.find((l) => l.id === tpl.cityId)!
    const cityVariance = (idx % 3) * 300
    const chainAPrice = baseOfflinePrice + cityVariance
    const chainBPrice = baseOfflinePrice + 500 + cityVariance
    const localPrice = Math.max(Math.round(mrp * 0.55), baseOfflinePrice - localDiscountOffset + (idx % 2) * 200)

    offers.push({
      id: `${productKey}-${tpl.cityId}-chain-a`,
      storeId: `${tpl.cityId}-chain-a`,
      storeName: isFashion ? `Lifestyle / Shoppers Stop — ${tpl.chainA.locality}` : tpl.chainA.name,
      storeType: 'chain',
      cityId: tpl.cityId,
      city: cityMeta.city,
      locality: tpl.chainA.locality,
      pincode: tpl.chainA.pincode,
      address: tpl.chainA.address,
      distanceKm: tpl.chainA.distanceKm,
      inStorePrice: chainAPrice,
      originalMrp: mrp,
      pickupAvailable: true,
      stockStatus: 'in_stock',
      openHours: '10:30 AM – 9:30 PM',
      phone: tpl.chainA.phone,
      highlights: isFashion
        ? ['Try size in-store', 'Same-day pickup', 'Official brand warranty']
        : ['Same-day pickup', 'Live demo unit', 'GST invoice'],
      lastVerifiedAt: new Date(Date.now() - (40 + idx * 15) * 60000).toISOString(),
    })

    offers.push({
      id: `${productKey}-${tpl.cityId}-chain-b`,
      storeId: `${tpl.cityId}-chain-b`,
      storeName: isFashion ? `Brand Factory / Trends — ${tpl.chainB.locality}` : tpl.chainB.name,
      storeType: 'chain',
      cityId: tpl.cityId,
      city: cityMeta.city,
      locality: tpl.chainB.locality,
      pincode: tpl.chainB.pincode,
      address: tpl.chainB.address,
      distanceKm: tpl.chainB.distanceKm,
      inStorePrice: chainBPrice,
      originalMrp: mrp,
      pickupAvailable: true,
      stockStatus: idx % 2 === 0 ? 'in_stock' : 'limited',
      openHours: '10:30 AM – 9:30 PM',
      phone: tpl.chainB.phone,
      highlights: isFashion
        ? ['Size exchange at counter', 'No delivery wait']
        : ['EMI & exchange counter', 'Sealed box check'],
      lastVerifiedAt: new Date(Date.now() - (95 + idx * 20) * 60000).toISOString(),
    })

    offers.push({
      id: `${productKey}-${tpl.cityId}-local`,
      storeId: `${tpl.cityId}-local`,
      storeName: isFashion ? `${tpl.cityId.toUpperCase()} Sports & Footwear Emporium` : tpl.localShop.name,
      storeType: 'independent',
      cityId: tpl.cityId,
      city: cityMeta.city,
      locality: tpl.localShop.locality,
      pincode: tpl.localShop.pincode,
      address: tpl.localShop.address,
      distanceKm: tpl.localShop.distanceKm,
      inStorePrice: localPrice,
      originalMrp: mrp,
      pickupAvailable: true,
      stockStatus: idx % 3 === 2 ? 'call_to_confirm' : 'in_stock',
      openHours: '11:00 AM – 8:30 PM (Closed Sun)',
      phone: tpl.localShop.phone,
      highlights: isFashion
        ? ['Multi-brand local outlet', 'GST bill provided', 'Negotiable bundle']
        : ['Authorized distributor stock', 'GST invoice', 'Inspect box before payment'],
      lastVerifiedAt: new Date(Date.now() - (120 + idx * 25) * 60000).toISOString(),
    })
  })

  return offers
}

function buildIntelligence(
  basePrice: number,
  currentLowest: number,
  minOfflineBase: number,
  seed: number,
  verdict: VerdictType,
  confidence: number,
  headline: string,
  summary: string,
  rationale: string[],
  expectedChangePercent: number,
): PriceIntelligence {
  const { history, forecast } = buildHistorySeries(basePrice, currentLowest, minOfflineBase, seed, verdict)
  const prices90 = history.slice(-30).map((p) => p.minOnlinePrice)
  const prices30 = history.slice(-10).map((p) => p.minOnlinePrice)
  const allPrices = history.map((p) => p.minOnlinePrice)

  const avg30d = Math.round(prices30.reduce((a, b) => a + b, 0) / prices30.length)
  const avg90d = Math.round(prices90.reduce((a, b) => a + b, 0) / prices90.length)
  const allTimeLow = Math.min(...allPrices, currentLowest, minOfflineBase)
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
    trendingDropPercent: 11,
    featuredComparison: true,
    specs: [
      { label: 'Processor', value: 'Apple M3 (8-Core CPU / 10-Core GPU)' },
      { label: 'Memory & Storage', value: '16GB Unified / 512GB SSD' },
      { label: 'Display', value: '13.6" Liquid Retina (500 nits)' },
      { label: 'Weight', value: '1.24 kg · Fanless Aluminum' },
    ],
    onlineOffers: [
      makeOnlineOffer('mba-amz', 'amazon', 'Amazon.in', 'marketplace', 114900, 134900, 0, true, 'Tomorrow by 9 PM', 'Clicktech Retail · GST invoice', 18),
      makeOnlineOffer('mba-flp', 'flipkart', 'Flipkart', 'marketplace', 116490, 134900, 0, true, '2 days', 'SuperComNet · Open-box delivery', 34),
      makeOnlineOffer('mba-crm', 'croma', 'Croma Online', 'retail_chain_online', 117900, 134900, 0, true, 'Express 4 hrs (select PINs)', 'Official Croma Store', 45),
      makeOnlineOffer('mba-rel', 'reliance', 'Reliance Digital', 'retail_chain_online', 118990, 134900, 0, true, '2–3 days', 'ResQ Warranty Eligible', 62),
      makeOnlineOffer('mba-cliq', 'tatacliq', 'Tata CLiQ', 'marketplace', 120500, 134900, 0, true, '3 days', 'Authorized Apple Seller', 90),
    ],
    physicalOffers: buildCityPhysicalOffers('mba', 134900, 116500, 3100),
    intelligence: buildIntelligence(
      121000,
      113400,
      113400,
      1,
      'BUY_NOW',
      0.86,
      'Strong Buy Window — Near 1-Year Low',
      'Current lowest omnichannel price sits 6.3% below its 90-day average. Independent tech hubs and top online listings are aligned near the festive floor.',
      [
        'Currently ₹7,600 below 90-day average across tracked Indian retailers.',
        'Historical pattern shows post-December pricing rebounds by 3–4% once year-end inventory clears.',
        'Local authorized distributors in your city currently undercut major online marketplaces by ₹1,500.',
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
    shortDescription: '15.6" FHD 144Hz 100% sRGB gaming & engineering laptop with RTX 4060 8GB.',
    imageUrl: '/products/lenovo-loq-15.jpg',
    mrp: 109990,
    trendingDropPercent: 8,
    featuredComparison: true,
    specs: [
      { label: 'Processor', value: 'AMD Ryzen 7 7435HS' },
      { label: 'Graphics', value: 'NVIDIA GeForce RTX 4060 8GB (105W)' },
      { label: 'Display', value: '15.6" IPS 144Hz · 100% sRGB' },
      { label: 'Memory & Storage', value: '24GB DDR5 / 512GB Gen4 SSD' },
    ],
    onlineOffers: [
      makeOnlineOffer('loq-flp', 'flipkart', 'Flipkart', 'marketplace', 85990, 109990, 0, true, 'Tomorrow', 'SVPeripherals · 7-day replacement', 24),
      makeOnlineOffer('loq-amz', 'amazon', 'Amazon.in', 'marketplace', 87490, 109990, 0, true, '2 days', 'Appario / Clicktech Retail', 30),
      makeOnlineOffer('loq-vjy', 'vijaysales', 'Vijay Sales', 'retail_chain_online', 89990, 109990, 0, true, '2–4 days', 'Brand Warranty Included', 75),
      makeOnlineOffer('loq-crm', 'croma', 'Croma Online', 'retail_chain_online', 91490, 109990, 0, false, 'Out of stock online', 'Check nearby store pickup', 110),
    ],
    physicalOffers: buildCityPhysicalOffers('loq', 109990, 88500, 3000),
    intelligence: buildIntelligence(
      89000,
      85500,
      85500,
      2,
      'BUY_NOW',
      0.81,
      'Good Time to Buy — Below 30-Day Median',
      'Both Flipkart and local IT market dealers are priced near the lowest band seen in the past 6 months.',
      [
        'RTX 4060 laptops in this tier rarely dip below ₹84,990 outside major Republic Day / Diwali sales.',
        '24GB DDR5 configuration saves an extra ₹3,200 upgrade cost.',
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
    shortDescription: '14" WUXGA anti-glare business ultrabook with spill-resistant keyboard & aluminum lid.',
    imageUrl: '/products/thinkpad-e14.jpg',
    mrp: 88900,
    specs: [
      { label: 'Processor', value: 'Intel Core Ultra 5 125U' },
      { label: 'Memory & Storage', value: '16GB DDR5 / 512GB NVMe' },
      { label: 'Display', value: '14" WUXGA (1920×1200) Anti-Glare' },
      { label: 'Ports', value: 'Thunderbolt 4, USB-C, RJ-45, HDMI 2.1' },
    ],
    onlineOffers: [
      makeOnlineOffer('tp-amz', 'amazon', 'Amazon.in', 'marketplace', 72490, 88900, 0, true, '2 days', 'Authorized Business Partner', 41),
      makeOnlineOffer('tp-flp', 'flipkart', 'Flipkart', 'marketplace', 73990, 88900, 0, true, '3 days', 'GST B2B Invoice Eligible', 58),
      makeOnlineOffer('tp-rel', 'reliance', 'Reliance Digital', 'retail_chain_online', 74990, 88900, 0, true, '3–4 days', '1-Yr Premier Support', 95),
    ],
    physicalOffers: buildCityPhysicalOffers('tp-e14', 88900, 73500, 2600),
    intelligence: buildIntelligence(
      68500,
      70900,
      70900,
      3,
      'WAIT',
      0.77,
      'Wait Recommended — Above 90-Day Baseline',
      'Current pricing is ~6% higher than November corporate-clearance levels. Forecast indicates a moderate drop within 2–3 weeks.',
      [
        'Current lowest (₹70,900) sits ₹4,200 above the 90-day moving average.',
        'Enterprise SKUs typically see end-of-quarter distributor rebates late in the month.',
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
    shortDescription: '1.2 kg slim EVO laptop with 3K 120Hz Lumina OLED panel & 75Wh battery.',
    imageUrl: '/products/zenbook-14-oled.jpg',
    mrp: 124990,
    specs: [
      { label: 'Processor', value: 'Intel Core Ultra 7 155H' },
      { label: 'Display', value: '14" 3K (2880×1800) 120Hz OLED' },
      { label: 'Memory & Storage', value: '16GB LPDDR5X / 1TB PCIe 4.0' },
      { label: 'Battery', value: '75Wh · USB-C Easy Charge' },
    ],
    onlineOffers: [
      makeOnlineOffer('zb-amz', 'amazon', 'Amazon.in', 'marketplace', 102990, 124990, 0, true, 'Tomorrow', 'ASUS Official Storefront', 14),
      makeOnlineOffer('zb-crm', 'croma', 'Croma Online', 'retail_chain_online', 104990, 124990, 0, true, 'Same-day express', 'In-store pickup ready', 33),
      makeOnlineOffer('zb-flp', 'flipkart', 'Flipkart', 'marketplace', 105490, 124990, 0, true, '2 days', 'RetailNet', 51),
      makeOnlineOffer('zb-vjy', 'vijaysales', 'Vijay Sales', 'retail_chain_online', 105990, 124990, 0, true, '2 days', 'Brand Warranty', 72),
    ],
    physicalOffers: buildCityPhysicalOffers('zenbook', 124990, 103990, 2900),
    intelligence: buildIntelligence(
      102000,
      101090,
      101090,
      4,
      'NEUTRAL',
      0.72,
      'Fair Market Price — Stable Band',
      'Prices across online and offline channels are tightly clustered within 2% of the 90-day average.',
      [
        'Low historical volatility (±2.4%) over the past 60 days.',
        'Buy now if you need it immediately; no strong short-term spike or drop signal.',
      ],
      -1.2,
    ),
  },
  {
    id: 'prod-iphone-16-128',
    slug: 'apple-iphone-16-128gb-ultramarine',
    name: 'Apple iPhone 16 (128GB)',
    brand: 'Apple',
    category: 'smartphones',
    categoryLabel: 'Smartphones',
    shortDescription: '6.1" Super Retina XDR OLED, A18 chip, 48MP Fusion camera, Camera Control button.',
    imageUrl: '/products/iphone-16.jpg',
    mrp: 79900,
    trendingDropPercent: 9,
    featuredComparison: true,
    specs: [
      { label: 'Chipset', value: 'Apple A18 (3nm)' },
      { label: 'Display', value: '6.1" Super Retina XDR OLED' },
      { label: 'Camera', value: '48MP Fusion + 12MP Ultra Wide' },
      { label: 'Connectivity', value: '5G, Wi-Fi 7, USB-C' },
    ],
    onlineOffers: [
      makeOnlineOffer('ip16-flp', 'flipkart', 'Flipkart', 'marketplace', 71999, 79900, 0, true, 'Tomorrow', 'SuperComNet · Open-box check', 11),
      makeOnlineOffer('ip16-amz', 'amazon', 'Amazon.in', 'marketplace', 72900, 79900, 0, true, 'Tomorrow', 'Appario / Clicktech Retail', 19),
      makeOnlineOffer('ip16-crm', 'croma', 'Croma Online', 'retail_chain_online', 73490, 79900, 0, true, '4 hrs express', 'Croma Authorized Apple Reseller', 29),
      makeOnlineOffer('ip16-rel', 'reliance', 'Reliance Digital', 'retail_chain_online', 73900, 79900, 0, true, '1–2 days', 'Store pickup available', 44),
      makeOnlineOffer('ip16-vjy', 'vijaysales', 'Vijay Sales', 'retail_chain_online', 73490, 79900, 0, true, '2 days', 'GST Invoice', 65),
    ],
    physicalOffers: buildCityPhysicalOffers('ip16', 79900, 73200, 1700),
    intelligence: buildIntelligence(
      75500,
      71500,
      71500,
      5,
      'BUY_NOW',
      0.84,
      'Strong Value — ₹8,400 Off MRP',
      'Online and authorized city retailers are currently matching festive-level discounts without requiring co-branded credit cards.',
      [
        'Priced ₹3,900 below the 90-day average across Indian marketplaces.',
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
    shortDescription: '6.2" Dynamic AMOLED 2X 120Hz compact flagship with Galaxy AI & 7 years of OS updates.',
    imageUrl: '/products/galaxy-s24.jpg',
    mrp: 79999,
    trendingDropPercent: 14,
    specs: [
      { label: 'Display', value: '6.2" LTPO AMOLED 2X (1–120Hz)' },
      { label: 'Storage', value: '256GB UFS 4.0 · 8GB RAM' },
      { label: 'Camera', value: '50MP OIS + 10MP 3x Telephoto + 12MP UW' },
      { label: 'Support', value: '7 Years OS & Security Updates' },
    ],
    onlineOffers: [
      makeOnlineOffer('s24-amz', 'amazon', 'Amazon.in', 'marketplace', 62499, 79999, 0, true, 'Tomorrow', 'Darshita Etel · Brand Warranty', 16),
      makeOnlineOffer('s24-flp', 'flipkart', 'Flipkart', 'marketplace', 63999, 79999, 0, true, '2 days', 'Authorized Samsung Seller', 28),
      makeOnlineOffer('s24-rel', 'reliance', 'Reliance Digital', 'retail_chain_online', 64999, 79999, 0, true, '2 days', 'Store Exchange Supported', 47),
      makeOnlineOffer('s24-crm', 'croma', 'Croma Online', 'retail_chain_online', 64999, 79999, 0, true, 'Express pickup', 'Live demo unit nearby', 63),
    ],
    physicalOffers: buildCityPhysicalOffers('s24', 79999, 63990, 2100),
    intelligence: buildIntelligence(
      64000,
      61890,
      61890,
      6,
      'WAIT',
      0.79,
      'Wait 2–3 Weeks — Successor Cycle Pressure',
      'Even after recent cuts, next-gen flagship announcements in January historically trigger another 6–9% clearance drop on S-series stock.',
      [
        'Observed downward slope of ~₹1,400/month over the last 60 days.',
        'Retail chains typically bundle extra instant rebates closer to January launch windows.',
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
      makeOnlineOffer('op13r-amz', 'amazon', 'Amazon.in', 'marketplace', 39999, 44999, 0, true, 'Tomorrow', 'Amazon Authorized Partner', 22),
      makeOnlineOffer('op13r-crm', 'croma', 'Croma Online', 'retail_chain_online', 40999, 44999, 0, true, 'Same-day pickup', 'Official Retail Partner', 38),
      makeOnlineOffer('op13r-rel', 'reliance', 'Reliance Digital', 'retail_chain_online', 40999, 44999, 0, true, '2 days', 'GST Billing', 52),
    ],
    physicalOffers: buildCityPhysicalOffers('op13r', 44999, 40500, 1100),
    intelligence: buildIntelligence(
      41500,
      39400,
      39400,
      7,
      'BUY_NOW',
      0.83,
      'Lowest Tracked Price Across Channels',
      'Priced cleanly at ₹39,400–₹39,999 with minimal spread between online and local city stores.',
      [
        'Matches all-time low tracked across major Indian retail partners.',
        'High stock availability both online and for same-day local pickup.',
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
    shortDescription: 'Industry-leading dual-processor ANC, 30-hour battery, multipoint Bluetooth 5.2.',
    imageUrl: '/products/sony-xm5.jpg',
    mrp: 34990,
    trendingDropPercent: 16,
    featuredComparison: true,
    specs: [
      { label: 'Noise Cancellation', value: '8 Microphones · Auto NC Optimizer' },
      { label: 'Battery Life', value: 'Up to 30 Hours (ANC On)' },
      { label: 'Connectivity', value: 'Multipoint Bluetooth 5.2 · LDAC' },
      { label: 'Weight', value: '250g · Soft Fit Leather' },
    ],
    onlineOffers: [
      makeOnlineOffer('xm5-flp', 'flipkart', 'Flipkart', 'marketplace', 24990, 34990, 0, true, 'Tomorrow', 'RetailNet · Brand Warranty', 12),
      makeOnlineOffer('xm5-amz', 'amazon', 'Amazon.in', 'marketplace', 25490, 34990, 0, true, 'Tomorrow', 'Clicktech Retail', 19),
      makeOnlineOffer('xm5-cliq', 'tatacliq', 'Tata CLiQ', 'marketplace', 26990, 34990, 0, true, '2–3 days', 'Sony Center Partner', 49),
      makeOnlineOffer('xm5-crm', 'croma', 'Croma Online', 'retail_chain_online', 27490, 34990, 0, true, '4 hrs express', 'Croma Audio Zone', 61),
    ],
    physicalOffers: buildCityPhysicalOffers('xm5', 34990, 26500, 1800),
    intelligence: buildIntelligence(
      27500,
      24700,
      24700,
      8,
      'BUY_NOW',
      0.89,
      'All-Time Low Territory — High Confidence Buy',
      'At ₹24,700–₹24,990, the XM5 is ₹3,100 below its 90-day average and near historical flash-sale lows.',
      [
        '90-day average is ₹27,900; current price sits in the bottom 8% of annual observations.',
        'Local audio dealers and Flipkart are both priced competitively right now.',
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
      makeOnlineOffer('nea-flp', 'flipkart', 'Flipkart', 'marketplace', 5999, 9999, 0, true, 'Tomorrow', 'Exclusive Launch Partner', 20),
      makeOnlineOffer('nea-myntra', 'myntra', 'Myntra', 'marketplace', 6299, 9999, 0, true, '2 days', 'Tech & Lifestyle Store', 35),
      makeOnlineOffer('nea-amz', 'amazon', 'Amazon.in', 'marketplace', 6499, 9999, 0, true, '2–3 days', 'Third-Party Reseller', 68),
      makeOnlineOffer('nea-meesho', 'meesho', 'Meesho Mall', 'marketplace', 6199, 9999, 0, true, '3–4 days', 'Meesho Mall Verified Brand', 82),
    ],
    physicalOffers: buildCityPhysicalOffers('nothing-ear-a', 9999, 6499, 600),
    intelligence: buildIntelligence(
      6500,
      5899,
      5899,
      9,
      'NEUTRAL',
      0.74,
      'Steady Pricing — Minor Fluctuations Only',
      'Available under ₹6,300 across Flipkart, Meesho Mall, and local dealers with minimal seasonal swings.',
      [
        'Tracks within ₹300 of its 60-day median.',
        'Meesho Mall and Flipkart lead online; local stores offer immediate pickup around ₹5,899–₹6,099.',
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
    trendingDropPercent: 10,
    specs: [
      { label: 'Resolution', value: '3840×2160 (4K UHD) IPS' },
      { label: 'Color', value: '95% DCI-P3 · Factory Calibrated' },
      { label: 'Power Delivery', value: 'USB-C 90W + 2× HDMI + DP' },
      { label: 'Stand', value: 'Height, Pivot & Tilt Adjustable' },
    ],
    onlineOffers: [
      makeOnlineOffer('lg27-amz', 'amazon', 'Amazon.in', 'marketplace', 31490, 45000, 0, true, '2 days', 'Clicktech Retail', 25),
      makeOnlineOffer('lg27-flp', 'flipkart', 'Flipkart', 'marketplace', 32490, 45000, 0, true, '3 days', 'RetailNet', 44),
      makeOnlineOffer('lg27-vjy', 'vijaysales', 'Vijay Sales', 'retail_chain_online', 33990, 45000, 0, true, '3–4 days', 'LG Brand Warranty', 91),
    ],
    physicalOffers: buildCityPhysicalOffers('lg27', 45000, 32900, 2100),
    intelligence: buildIntelligence(
      33200,
      30800,
      30800,
      10,
      'BUY_NOW',
      0.82,
      'Strong Deal for Creator & MacBook Setups',
      'Local IT markets (₹30,800) and Amazon.in (₹31,490) are both well below the ₹34,500 90-day average.',
      [
        '4K 90W USB-C monitors rarely stay under ₹31,500 for more than 10–14 days.',
        'Buying locally allows dead-pixel inspection at the counter before carrying home.',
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
    shortDescription: 'Dual-band GPS, bright 1.3" AMOLED, Training Readiness & 13-day smartwatch battery.',
    imageUrl: '/placeholders/wearables.svg',
    mrp: 50490,
    specs: [
      { label: 'Display', value: '1.3" AMOLED Touchscreen + 5 Buttons' },
      { label: 'GPS', value: 'SatIQ Multi-Band GNSS' },
      { label: 'Battery', value: 'Up to 13 Days (Smartwatch Mode)' },
      { label: 'Sensors', value: 'Elevate v4 HR, Pulse Ox, HRV' },
    ],
    onlineOffers: [
      makeOnlineOffer('g265-amz', 'amazon', 'Amazon.in', 'marketplace', 42990, 50490, 0, true, '2 days', 'Garmin India Authorized', 37),
      makeOnlineOffer('g265-cliq', 'tatacliq', 'Tata CLiQ', 'marketplace', 43990, 50490, 0, true, '3 days', 'Official Distributor', 60),
      makeOnlineOffer('g265-flp', 'flipkart', 'Flipkart', 'marketplace', 44490, 50490, 0, true, '3 days', 'SuperComNet', 77),
    ],
    physicalOffers: buildCityPhysicalOffers('g265', 50490, 43990, 1500),
    intelligence: buildIntelligence(
      40500,
      42490,
      42490,
      11,
      'WAIT',
      0.75,
      'Wait — Currently Above Average Marathon Season Offers',
      'Price has crept back toward ₹43,000 after recent running-event promos. Forecast shows a likely dip toward ₹39,500.',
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
    categoryLabel: 'Footwear & Lifestyle',
    shortDescription: 'Max-cushion neutral road runner with FF BLAST PLUS ECO & Hybrid ASICSGRIP outsole.',
    imageUrl: '/placeholders/footwear.svg',
    mrp: 16999,
    trendingDropPercent: 18,
    specs: [
      { label: 'Cushioning', value: 'FF BLAST PLUS ECO + PureGEL' },
      { label: 'Outsole', value: 'Hybrid ASICSGRIP Rubber' },
      { label: 'Drop / Weight', value: '8mm Drop · 304g' },
      { label: 'Fit', value: 'Engineered Knit Upper (Neutral)' },
    ],
    onlineOffers: [
      makeOnlineOffer('nim-myntra', 'myntra', 'Myntra', 'marketplace', 11499, 16999, 0, true, '2 days', 'ASICS India Official · Easy Size Exchange', 15),
      makeOnlineOffer('nim-flp', 'flipkart', 'Flipkart', 'marketplace', 11899, 16999, 0, true, '2–3 days', 'HSAtlastradeFashion', 26),
      makeOnlineOffer('nim-amz', 'amazon', 'Amazon.in', 'marketplace', 12499, 16999, 0, true, '2 days', 'Cocoblu Retail', 42),
      makeOnlineOffer('nim-meesho', 'meesho', 'Meesho Mall', 'marketplace', 11799, 16999, 99, true, '4 days', 'Meesho Mall Partner · ₹99 shipping', 54),
      makeOnlineOffer('nim-cliq', 'tatacliq', 'Tata CLiQ', 'marketplace', 12299, 16999, 0, true, '3 days', 'Tata CLiQ Fashion', 70),
    ],
    physicalOffers: buildCityPhysicalOffers('nimbus26', 16999, 12499, 1300, true),
    intelligence: buildIntelligence(
      13200,
      11199,
      11199,
      12,
      'BUY_NOW',
      0.87,
      '32% Below MRP — Best Window Across Fashion & Sports Stores',
      'Both Myntra (₹11,499) and local multi-brand footwear outlets (₹11,199–₹11,399) are at multi-month lows.',
      [
        'Popular UK 8–10 sizes tend to sell out quickly below ₹12,000.',
        'Nearby stores let you verify arch fit before paying.',
      ],
      5.2,
    ),
  },
]
