const baseUrl = import.meta.env.BASE_URL || "/";

export function assetPath(path: string, runtimeBase = baseUrl): string {
  const normalizedBase = runtimeBase.endsWith("/") ? runtimeBase : `${runtimeBase}/`;
  const optimizedPath = path.replace(/\.png(?=$|[?#])/i, ".webp");
  return `${normalizedBase}${optimizedPath.replace(/^\/+/, "")}`;
}

export function cssAssetUrl(path: string, runtimeBase = baseUrl): string {
  const cleanPath = path.replace(/^\/+/, "");
  return `url("${assetPath(cleanPath, runtimeBase)}")`;
}
