const baseUrl = import.meta.env.BASE_URL || "/";

export function assetPath(path: string): string {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}${path.replace(/^\/+/, "")}`;
}

export function cssAssetUrl(path: string): string {
  const cleanPath = path.replace(/^\/+/, "");
  if (baseUrl === "./" || baseUrl === "") {
    return `url("../${cleanPath}")`;
  }
  return `url("${assetPath(cleanPath)}")`;
}
