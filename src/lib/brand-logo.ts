const BRAND_SLUG_ALIASES: Record<string, string> = {
  mercedesbenz: "mercedes",
  mercedes: "mercedes",
  vw: "volkswagen",
  landrover: "landrover",
  alfaromeo: "alfaromeo",
  astonmartin: "astonmartin",
  rollsroyce: "rollsroyce",
  ds: "dsautomobiles",
  dsautomobiles: "dsautomobiles",
  mitsubishimotors: "mitsubishi",
};

export function brandLogoSlug(brand: string): string {
  const normalized = brand
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .replace(/[^a-z0-9]/g, "");

  return BRAND_SLUG_ALIASES[normalized] || normalized;
}
