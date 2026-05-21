"use client";

import Image from "next/image";
import { LUXURY_FALLBACK_GRADIENT, resolvePropertyImage } from "@/lib/images";

type Props = {
  manualImageUrl?: string | null;
  imageUrl?: string | null;
  alt: string;
  address?: string;
  suburb?: string;
  className?: string;
  fill?: boolean;
  priority?: boolean;
  /** When false, fallback is a clean gradient only (no address overlay). */
  showFallbackLabel?: boolean;
};

export function PropertyImage({
  manualImageUrl,
  imageUrl,
  alt,
  address,
  suburb,
  className = "object-cover",
  fill = true,
  priority,
  showFallbackLabel = false,
}: Props) {
  const resolved = resolvePropertyImage(manualImageUrl, imageUrl);

  if (!resolved) {
    return (
      <div
        className="relative flex h-full w-full items-center justify-center"
        style={{ background: LUXURY_FALLBACK_GRADIENT }}
        aria-label={alt}
      >
        {showFallbackLabel && address ? (
          <div className="px-6 text-center">
            <p className="font-display text-lg font-light text-cream/85 md:text-xl">{address}</p>
            {suburb ? (
              <p className="mt-2 text-[10px] uppercase tracking-[0.3em] text-gold-light/70">
                {suburb}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="h-px w-16 bg-gold/40" aria-hidden />
        )}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <Image
        src={resolved}
        alt={alt}
        fill={fill}
        priority={priority}
        className={className}
        sizes="(max-width: 768px) 100vw, 50vw"
        unoptimized={!resolved.includes("lrealestate")}
      />
    </div>
  );
}
