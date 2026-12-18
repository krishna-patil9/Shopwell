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

export const productSummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  brand: z.string(),
  category: categorySlugSchema,
  categoryLabel: z.string(),
  shortDescription: z.string(),
  imageUrl: z.string(),
  mrp: z.number().nonnegative(),
  lowestOnlinePrice: z.number().nonnegative().nullable(),
  lowestNearbyPrice: z.number().nonnegative().nullable(),
  overallLowestPrice: z.number().nonnegative(),
  bestChannel: z.enum(['online', 'nearby']),
  bestSourceName: z.string(),
  onlineOfferCount: z.number().int().nonnegative(),
  nearbyStoreCount: z.number().int().nonnegative(),
  savingsVsMrpPercent: z.number(),
  verdict: verdictSchema,
  confidence: z.number().min(0).max(1),
  expectedChangePercent: z.number(),
  trendingDropPercent: z.number().optional(),
  specs: z.array(productSpecSchema),
})

export const paginatedProductsResponseSchema = z.object({
  items: z.array(productSummarySchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  availableBrands: z.array(z.string()),
})
