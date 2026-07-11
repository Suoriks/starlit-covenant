import { ChevronLeft, ChevronRight, FastForward, MapPin, Target } from "lucide-react";
import { useEffect, useId, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { useDialogFocus } from "../../hooks/useDialogFocus";
import type { StoryBeat, StoryScene, VisualNovelCopy } from "./types";
import "./visual-novel-scene.css";

const defaultCopy: VisualNovelCopy = {
  sceneLabel: "Сюжетная сцена",
  objectiveLabel: "Цель",
  previous: "Назад",
  next: "Далее",
  complete: "Продолжить",
  skip: "Пропустить сцену",
  progress: (current, total) => `Реплика ${current} из ${total}`,
  emptyScene: "Для этой сцены пока нет реплик."
};

export interface VisualNovelSceneProps {
  scene: StoryScene;
  onComplete: () => void;
  onSkip?: () => void;
  onBeatChange?: (index: number, beat: StoryBeat) => void;
  resolvePortrait?: (heroineId: string, beat: StoryBeat) => string | undefined;
  reducedMotion?: boolean;
  initialBeatIndex?: number;
  allowBacktrack?: boolean;
  completeLabel?: string;
  copy?: Partial<VisualNovelCopy>;
  className?: string;
}

interface SceneCursor {
  sceneId: string;
  beatIndex: number;
}

function clampBeatIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(Math.max(Math.trunc(index), 0), total - 1);
}

function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName);
}

function isActionTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest("button, a, input, select, textarea, [contenteditable='true']"));
}

function backdropStyle(background?: string): CSSProperties | undefined {
  if (!background) return undefined;
  return { backgroundImage: `url(${JSON.stringify(background)})` };
}

export default function VisualNovelScene({
  scene,
  onComplete,
  onSkip,
  onBeatChange,
  resolvePortrait,
  reducedMotion = false,
  initialBeatIndex = 0,
  allowBacktrack = true,
  completeLabel,
  copy: copyOverrides,
  className = ""
}: VisualNovelSceneProps) {
  const copy = { ...defaultCopy, ...copyOverrides };
  const [cursor, setCursor] = useState<SceneCursor>(() => ({
    sceneId: scene.id,
    beatIndex: clampBeatIndex(initialBeatIndex, scene.beats.length)
  }));
  const beatIndex = cursor.sceneId === scene.id
    ? clampBeatIndex(cursor.beatIndex, scene.beats.length)
    : clampBeatIndex(initialBeatIndex, scene.beats.length);
  const beat = scene.beats[beatIndex];
  const titleId = useId();
  const dialogueId = useId();
  const objectiveId = useId();
  const handleSkip = () => onSkip?.();
  const dialogRef = useDialogFocus<HTMLElement>(handleSkip, {
    initialFocusContainer: true,
    restoreFocusSelector: '[data-tutorial-target="hand"], [data-tutorial-target="battle"], #main-content'
  });

  useEffect(() => {
    setCursor((current) => current.sceneId === scene.id
      ? current
      : { sceneId: scene.id, beatIndex: clampBeatIndex(initialBeatIndex, scene.beats.length) });
  }, [initialBeatIndex, scene.beats.length, scene.id]);

  function setBeat(nextIndex: number) {
    const clampedIndex = clampBeatIndex(nextIndex, scene.beats.length);
    setCursor({ sceneId: scene.id, beatIndex: clampedIndex });
    const nextBeat = scene.beats[clampedIndex];
    if (nextBeat && clampedIndex !== beatIndex) {
      onBeatChange?.(clampedIndex, nextBeat);
    }
  }

  function advance() {
    if (!beat || beatIndex >= scene.beats.length - 1) {
      onComplete();
      return;
    }
    setBeat(beatIndex + 1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || isTextEntryTarget(event.target)) {
      return;
    }
    if (event.key === "ArrowRight" || ((event.key === "Enter" || event.key === " ") && !isActionTarget(event.target))) {
      event.preventDefault();
      advance();
      return;
    }
    if (event.key === "ArrowLeft" && allowBacktrack && beatIndex > 0) {
      event.preventDefault();
      setBeat(beatIndex - 1);
    }
  }

  const mood = beat?.mood ?? scene.tone ?? "calm";
  const background = beat?.background ?? scene.backdrop;
  const portrait = beat?.portrait ?? (beat?.heroineId ? resolvePortrait?.(beat.heroineId, beat) : undefined);
  const illustration = beat?.illustration;
  const portraitSide = beat?.portraitSide ?? (beat?.heroineId ? "left" : portrait ? "right" : "left");
  const stageVisualClass = illustration
    ? "vn-scene__stage--illustrated"
    : portrait
      ? `vn-scene__stage--portrait-${portraitSide}`
      : "vn-scene__stage--no-portrait";
  const progressText = copy.progress(Math.min(beatIndex + 1, scene.beats.length), scene.beats.length);
  const isLastBeat = beatIndex >= scene.beats.length - 1;

  return (
    <div
      className={`vn-scene ${className}`.trim()}
      data-motion={reducedMotion ? "reduced" : "full"}
      data-mood={mood}
      data-scene-id={scene.id}
      data-tutorial-target="story"
      tabIndex={-1}
    >
      <div className="vn-scene__backdrop" style={backdropStyle(background)} aria-hidden="true" />
      <div className="vn-scene__veil" aria-hidden="true" />
      <section
        ref={dialogRef}
        className="vn-scene__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={beat ? `${scene.objective ? `${objectiveId} ` : ""}${dialogueId}` : undefined}
        onKeyDown={handleKeyDown}
        tabIndex={-1}
      >
        <header className="vn-scene__header">
          <div>
            <div className="vn-scene__eyebrow-row">
              <p className="vn-scene__eyebrow">{copy.sceneLabel}</p>
              {scene.chapter ? (
                <>
                  <span className="vn-scene__eyebrow-divider" aria-hidden="true">/</span>
                  <p className="vn-scene__chapter">{scene.chapter}</p>
                </>
              ) : null}
            </div>
            <h2 id={titleId}>{scene.title}</h2>
            {scene.location ? (
              <p className="vn-scene__location">
                <MapPin size={15} aria-hidden="true" />
                {scene.location}
              </p>
            ) : null}
          </div>
          {onSkip ? (
            <button className="vn-scene__skip" type="button" onClick={handleSkip}>
              <FastForward size={17} aria-hidden="true" />
              {copy.skip}
            </button>
          ) : null}
        </header>

        {scene.objective ? (
          <aside className="vn-scene__objective">
            <Target size={17} aria-hidden="true" />
            <p id={objectiveId}>
              <strong>{copy.objectiveLabel}:</strong>{" "}
              {scene.objective}
            </p>
          </aside>
        ) : null}

        {beat ? (
          <div
            className={`vn-scene__stage vn-scene__stage--${mood} ${stageVisualClass}`}
            data-portrait-side={!illustration && portrait ? portraitSide : undefined}
            data-scene-visual={illustration ? "illustration" : portrait ? "portrait" : "none"}
            key={beat.id ?? `${scene.id}-${beatIndex}`}
          >
            {illustration ? (
              <figure className="vn-scene__illustration">
                <img src={illustration} alt={beat.illustrationAlt ?? ""} />
              </figure>
            ) : portrait ? (
              <div className="vn-scene__portrait has-image">
                <img src={portrait} alt={beat.portraitAlt ?? beat.speaker} />
              </div>
            ) : null}
            <div className="vn-scene__speech" aria-live="polite" aria-atomic="true">
              {beat.cue ? <p className="vn-scene__cue">{beat.cue}</p> : null}
              <p className="vn-scene__speaker">{beat.speaker}</p>
              <blockquote id={dialogueId}>{beat.text}</blockquote>
            </div>
          </div>
        ) : (
          <p className="vn-scene__empty" role="status">{copy.emptyScene}</p>
        )}

        <footer className="vn-scene__footer">
          <div
            className="vn-scene__progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={scene.beats.length}
            aria-valuenow={beat ? beatIndex + 1 : 0}
            aria-valuetext={progressText}
          >
            <span style={{ width: `${scene.beats.length ? ((beatIndex + 1) / scene.beats.length) * 100 : 0}%` }} />
          </div>
          <span className="vn-scene__progress-label">{progressText}</span>
          <div className="vn-scene__actions">
            {allowBacktrack ? (
              <button className="vn-scene__button vn-scene__button--secondary" type="button" disabled={beatIndex === 0} onClick={() => setBeat(beatIndex - 1)}>
                <ChevronLeft size={18} aria-hidden="true" />
                {copy.previous}
              </button>
            ) : null}
            <button className="vn-scene__button vn-scene__button--primary" type="button" onClick={advance}>
              {isLastBeat ? (completeLabel ?? copy.complete) : copy.next}
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
