import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { CategorySlug } from '@/types/domain'

interface ProductImageProps {
  src?: string
  category: CategorySlug
  alt: string
  className?: string
  imgClassName?: string
}

/**
 * Studio-grade product image pedestal with graceful category SVG fallback.
 * Uses #F5F5F7 Apple-inspired neutral studio backdrop and handles missing/broken URLs cleanly.
 */
export function ProductImage({ src, category, alt, className, imgClassName }: ProductImageProps) {
  const fallbackSrc = `/placeholders/${category}.svg`
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const currentSrc = !src || failedSrc === src ? fallbackSrc : src
  const isFallback = currentSrc === fallbackSrc

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-2xl bg-[#F5F5F7]',
        className,
      )}
    >
      <img
        src={currentSrc}
        alt={alt}
        loading="lazy"
        onError={() => {
          if (src && failedSrc !== src) {
            setFailedSrc(src)
          }
        }}
        className={cn(
          'h-full w-full transition-transform duration-500 ease-out',
          isFallback ? 'object-contain p-5' : 'object-cover',
          imgClassName,
        )}
      />
    </div>
  )
}
