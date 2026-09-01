"use client";

import { useState } from "react";
import { CarIcon } from "@/components/ios/icons";
import { brandLogoSlug } from "@/lib/brand-logo";

export function VehicleLogo({
  brand,
  size = 22,
  colorHex = "FF9F0A",
  className,
}: {
  brand: string;
  size?: number;
  colorHex?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const slug = brandLogoSlug(brand);

  if (failed || !slug) {
    return <CarIcon color={`#${colorHex}`} size={size} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://cdn.simpleicons.org/${slug}/${colorHex}`}
      alt=""
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size, objectFit: "contain" }}
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
