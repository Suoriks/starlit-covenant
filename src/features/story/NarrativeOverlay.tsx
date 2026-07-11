import { useEffect } from "react";
import { getStoryScene } from "../../data/storyScenes";
import { registerTranslations } from "../../i18n/domTranslation";
import { ruEnNarrativeDictionary } from "../../i18n/ruEnNarrativeDictionary.generated";
import { assetPath } from "../../ui/assets";
import { heroinePortraitSrc } from "../../ui/viewHelpers";
import { VisualNovelScene } from ".";
import type { StoryScene } from "./types";

registerTranslations(ruEnNarrativeDictionary);

const runtimeSceneCache = new Map<string, StoryScene>();

export interface NarrativeOverlayProps {
  sceneId: string;
  onComplete: () => void;
  reducedMotion?: boolean;
  completeLabel?: string;
}

function storyAssetPath(path?: string): string | undefined {
  if (!path || /^(?:data:|blob:|https?:)/i.test(path)) {
    return path;
  }
  return assetPath(path);
}

function resolveRuntimeScene(scene: StoryScene): StoryScene {
  const cached = runtimeSceneCache.get(scene.id);
  if (cached) {
    return cached;
  }
  const resolved: StoryScene = {
    ...scene,
    backdrop: storyAssetPath(scene.backdrop),
    beats: scene.beats.map((beat) => ({
      ...beat,
      portrait: storyAssetPath(beat.portrait),
      background: storyAssetPath(beat.background),
      illustration: storyAssetPath(beat.illustration)
    }))
  };
  runtimeSceneCache.set(scene.id, resolved);
  return resolved;
}

export default function NarrativeOverlay({
  sceneId,
  onComplete,
  reducedMotion = false,
  completeLabel
}: NarrativeOverlayProps) {
  const scene = getStoryScene(sceneId);

  useEffect(() => {
    if (!scene) {
      onComplete();
    }
  }, [onComplete, scene]);

  if (!scene) {
    return null;
  }

  return (
    <VisualNovelScene
      scene={resolveRuntimeScene(scene)}
      onComplete={onComplete}
      onSkip={onComplete}
      resolvePortrait={heroinePortraitSrc}
      reducedMotion={reducedMotion}
      completeLabel={completeLabel}
    />
  );
}
