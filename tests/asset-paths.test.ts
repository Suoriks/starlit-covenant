import { describe, expect, it } from "vitest";
import { assetPath, cssAssetUrl } from "../src/ui/assets";

describe("runtime asset paths", () => {
  it("uses optimized WebP art and keeps packaged paths relative to index.html", () => {
    expect(assetPath("assets/heroines/iris.png", "./")).toBe("./assets/heroines/iris.webp");
    expect(cssAssetUrl("assets/key-art.png", "./")).toBe('url("./assets/key-art.webp")');
    expect(cssAssetUrl("assets/key-art.png", "../")).toBe('url("../assets/key-art.webp")');
  });

  it("does not rewrite non-PNG assets", () => {
    expect(assetPath("assets/cards/fallback.svg", "./")).toBe("./assets/cards/fallback.svg");
  });
});
