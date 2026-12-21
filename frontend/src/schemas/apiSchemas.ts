import { z } from 'zod'

export const verdictSchema = z.enum(['BUY_NOW', 'WAIT', 'NEUTRAL'])

export const categorySlugSchema = z.enum([
  'laptops',
  'smartphones',
  'audio',
  'monitors',
  'wearables',
  'footwear',
])

export const productSpecSchema = z.object({
  label: z.string(),
  value: z.string(),
})

export const productImageAssetSchema = z.object({
  id: z.string(),
  imageUrl: z.string(),
  cdnUrl: z.string().nullable().optional(),
  altText: z.string(),
  marketplaceId: z.string().nullable().optional(),
  marketplaceName: z.string().nullable().optional(),
  sourceType: z.string(),
  sourceProvider: z.string(),
  licenseMode: z.string().optional(),
  status: z.string().optional(),
  isPrimary: z.boolean(),
  displayOrder: z.number().int(),
})

export const productSummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  brand: z.string(),
  category: categorySlugSchema,
  categoryLabel: z.string(),
  shortDescription: z.string(),
  imageUrl: z.string(),
  images: z.array(productImageAssetSchema).optional(),
  mrp: z.number().nonnegative(),
  rating: z.number().nullable().optional(),
  reviewCount: z.number().int().nullable().optional(),
  lowestOnlinePrice: z.number().nonnegative(),
  bestMarketplaceId: z.string(),
  bestMarketplaceName: z.string(),
  onlineOfferCount: z.number().int().nonnegative(),
  savingsVsMrpPercent: z.number(),
  verdict: verdictSchema,
  confidence: z.number().min(0).max(1),
  expectedChangePercent: z.number(),
  trendingDropPercent: z.number().nullable().optional(),
  specs: z.array(productSpecSchema),
})

export const paginatedProductsResponseSchema = z.object({
  items: z.array(productSummarySchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  availableBrands: z.array(z.string()),
  availableMarketplaces: z.array(z.string()),
})

export const categoryInfoSchema = z.object({
  slug: categorySlugSchema,
  name: z.string(),
  description: z.string(),
  productCount: z.number().int().nonnegative(),
})

export const onlineOfferSchema = z.object({
  id: z.string(),
  marketplaceId: z.string(),
  marketplaceName: z.string(),
  marketplaceType: z.string(),
  price: z.number().nonnegative(),
  originalMrp: z.number().nonnegative(),
  shippingCost: z.number().nonnegative(),
  totalPrice: z.number().nonnegative(),
  inStock: z.boolean(),
  deliveryEstimate: z.string(),
  sellerNote: z.string(),
  url: z.string(),
  listingImageUrl: z.string().nullable().optional(),
  isDemoData: z.boolean().optional(),
  lastUpdatedAt: z.string(),
})

export const priceHistoryPointSchema = z.object({
  date: z.string(),
  minOnlinePrice: z.number().nonnegative(),
  avgOnlinePrice: z.number().nonnegative(),
})

export const priceForecastPointSchema = z.object({
  date: z.string(),
  predictedPrice: z.number().nonnegative(),
  lowerBound: z.number().nonnegative(),
  upperBound: z.number().nonnegative(),
})

export const priceIntelligenceSchema = z.object({
  verdict: verdictSchema,
  confidence: z.number().min(0).max(1),
  headline: z.string(),
  summary: z.string(),
  rationale: z.array(z.string()),
  metrics: z.object({
    currentLowest: z.number().nonnegative(),
    avg30d: z.number().nonnegative(),
    avg90d: z.number().nonnegative(),
    allTimeLow: z.number().nonnegative(),
    allTimeHigh: z.number().nonnegative(),
    predicted30dLow: z.number().nonnegative(),
    expectedChangePercent: z.number(),
  }),
  history: z.array(priceHistoryPointSchema),
  forecast: z.array(priceForecastPointSchema),
})

export const productSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  brand: z.string(),
  category: categorySlugSchema,
  categoryLabel: z.string(),
  shortDescription: z.string(),
  imageUrl: z.string(),
  images: z.array(productImageAssetSchema).optional(),
  mrp: z.number().nonnegative(),
  rating: z.number().nullable().optional(),
  reviewCount: z.number().int().nullable().optional(),
  specs: z.array(productSpecSchema),
  onlineOffers: z.array(onlineOfferSchema),
  intelligence: priceIntelligenceSchema,
  trendingDropPercent: z.number().nullable().optional(),
  featuredComparison: z.boolean().optional(),
})

export const orderIntentSchema = z.object({
  id: z.string(),
  clientId: z.string(),
  productSlug: z.string(),
  productName: z.string(),
  offerId: z.string(),
  marketplaceId: z.string(),
  marketplaceName: z.string(),
  quotedPrice: z.number().nonnegative(),
  quantity: z.number().int().positive(),
  status: z.enum(['pending_confirmation', 'confirmed_handoff', 'cancelled']),
  agentRationale: z.string(),
  merchantUrl: z.string(),
  confirmedAt: z.string().nullable().optional(),
  createdAt: z.string(),
})
