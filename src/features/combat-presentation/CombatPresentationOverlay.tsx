import { Flame, HeartPulse, Shield, ShieldAlert, Skull, Sparkles, Swords } from "lucide-react";
import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import { announceCombatPresentation } from "./model";
import type { CombatPresentationEvent, CombatPresentationKind } from "./model";
import "./combat-presentation.css";

export interface CombatPresentationOverlayProps {
  events: readonly CombatPresentationEvent[];
  sequenceKey?: string | number;
  reducedMotion?: boolean;
  intensity?: number;
  durationMs?: number;
  onSequenceEnd?: () => void;
  className?: string;
}

function iconFor(kind: CombatPresentationKind): ReactNode {
  const props = { size: 28, strokeWidth: 2.3, "aria-hidden": true } as const;
  switch (kind) {
    case "attack": return <Swords {...props} />;
    case "shield": return <Shield {...props} />;
    case "heal": return <HeartPulse {...props} />;
    case "burn": return <Flame {...props} />;
    case "weak": return <ShieldAlert {...props} />;
    case "victory": return <Sparkles {...props} />;
    case "defeat": return <Skull {...props} />;
  }
}

function clampIntensity(intensity: number): number {
  if (!Number.isFinite(intensity)) return 0.7;
  return Math.min(Math.max(intensity, 0), 100) / 100;
}

export default function CombatPresentationOverlay({
  events,
  sequenceKey = "combat",
  reducedMotion = false,
  intensity = 70,
  durationMs = 1050,
  onSequenceEnd,
  className = ""
}: CombatPresentationOverlayProps) {
  const onSequenceEndRef = useRef(onSequenceEnd);
  onSequenceEndRef.current = onSequenceEnd;
  const eventSignature = events.map((event) => `${event.id}:${event.kind}:${event.value ?? ""}:${event.label}`).join("|");
  const safeDuration = Number.isFinite(durationMs) ? Math.max(0, Math.trunc(durationMs)) : 1050;
  const hasSequenceEndHandler = Boolean(onSequenceEnd);
  const visualIntensity = clampIntensity(intensity);
  const motionReduced = reducedMotion || visualIntensity === 0;

  useEffect(() => {
    if (events.length === 0 || !onSequenceEndRef.current) return;
    const staggerTail = Math.max(0, events.length - 1) * 55;
    const timer = window.setTimeout(() => onSequenceEndRef.current?.(), motionReduced ? 80 : safeDuration + staggerTail);
    return () => window.clearTimeout(timer);
  }, [eventSignature, events.length, hasSequenceEndHandler, motionReduced, safeDuration, sequenceKey]);

  if (events.length === 0) return null;

  const style = {
    "--combat-presentation-intensity": visualIntensity,
    "--combat-presentation-duration": `${safeDuration}ms`
  } as CSSProperties;
  const announcement = announceCombatPresentation(events);

  return (
    <div
      className={`combat-presentation ${className}`.trim()}
      style={style}
      data-motion={motionReduced ? "reduced" : "full"}
      data-sequence-key={sequenceKey}
      aria-live="polite"
      aria-atomic="true"
      role="status"
    >
      <span className="combat-presentation__announcement">{announcement}</span>
      <div className="combat-presentation__visuals" aria-hidden="true">
        {events.map((event, index) => (
          <div
            className={`combat-presentation__event combat-presentation__event--${event.kind}`}
            data-kind={event.kind}
            data-target={event.target}
            key={`${sequenceKey}-${event.id}-${index}`}
            style={{ "--combat-event-index": index } as CSSProperties}
          >
            <span className="combat-presentation__burst" />
            <span className="combat-presentation__icon">{iconFor(event.kind)}</span>
            <strong>{event.label}</strong>
            {event.detail ? <small>{event.detail}</small> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
