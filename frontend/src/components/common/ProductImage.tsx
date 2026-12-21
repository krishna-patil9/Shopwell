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

function buildCloudinarySrcSet(url?: string): string | undefined {
  if (!url || !url.includes('res.cloudinary.com/') || !url.includes('/w_800,')) {
    return undefined
  }
  const w320 = url.replace('/w_800,', '/w_320,')
  const w640 = url.replace('/w_800,', '/w_640,')
  return `${w320} 320w, ${w640} 640w, ${url} 800w`
}

/**
 * Clean product image pedestal (#F3F5F8) with loading shimmer, optional CDN srcSet,
 * and category SVG fallback. Uses object-contain so product proportions are never cropped.
 */
export function ProductImage({ src, category, alt, className, imgClassName }: ProductImageProps) {
  const fallbackSrc = `/placeholders/${category}.svg`
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)

  const currentSrc = !src || failedSrc === src ? fallbackSrc : src
  const isFallback = currentSrc === fallbackSrc
  const isLoaded = isFallback || loadedSrc === currentSrc
  const srcSet = isFallback ? undefined : buildCloudinarySrcSet(currentSrc)

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-xl bg-[#F3F5F8]',
        className,
      )}
    >
      {!isLoaded && <div className="absolute inset-0 animate-pulse bg-slate-200/60" />}
      <img
        src={currentSrc}
        srcSet={srcSet}
        sizes={srcSet ? '(max-width: 640px) 320px, (max-width: 1024px) 640px, 800px' : undefined}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoadedSrc(currentSrc)}
        onError={() => {
          if (src && failedSrc !== src) {
            setFailedSrc(src)
          }
        }}
        className={cn(
          'h-full w-full object-contain transition-all duration-300 ease-out',
          isFallback ? 'p-5' : 'p-2.5',
          isLoaded ? 'opacity-100' : 'opacity-0',
          imgClassName,
        )}
      />
    </div>
  )
}
