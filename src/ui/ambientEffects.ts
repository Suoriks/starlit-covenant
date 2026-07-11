import type { CSSProperties } from "react";

export const ambientStars = Array.from({ length: 18 }, (_, index) => index);
export const floatingCards = Array.from({ length: 5 }, (_, index) => index);

export function particleStyle(index: number, xSeed: number, ySeed: number): CSSProperties {
  return {
    "--x": `${(index * xSeed + 9) % 96}%`,
    "--y": `${(index * ySeed + 12) % 74}%`,
    "--delay": `${index * -0.23}s`
  } as CSSProperties;
}

export function summonParticleStyle(index: number): CSSProperties {
  return {
    "--x": `${(index * 31 + 13) % 92}%`,
    "--y": `${(index * 47 + 9) % 88}%`,
    "--delay": `${index * -0.34}s`
  } as CSSProperties;
}

export function floatingCardStyle(index: number): CSSProperties {
  return {
    "--left": `${58 + index * 7}%`,
    "--top": `${20 + index * 8}%`,
    "--rotate": `${-18 + index * 9}deg`,
    "--delay": `${index * -1.1}s`
  } as CSSProperties;
}
