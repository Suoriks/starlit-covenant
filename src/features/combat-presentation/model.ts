export type CombatPresentationKind = "attack" | "shield" | "heal" | "burn" | "weak" | "victory" | "defeat";
export type CombatPresentationTarget = "enemy" | "player" | "scene";
export type CombatPresentationPhase = "player" | "won" | "lost";

export interface CombatPresentationMoment {
  cardName?: string;
  damage?: number;
  shieldBreak?: number;
  blockGained?: number;
  healGained?: number;
  burnAdded?: number;
  weakAdded?: number;
  finisher?: boolean;
}

export interface CombatPresentationEvent {
  id: string;
  kind: CombatPresentationKind;
  target: CombatPresentationTarget;
  label: string;
  announcement: string;
  value?: number;
  detail?: string;
}

function positive(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, Math.trunc(value ?? 0)) : 0;
}

function eventId(kind: CombatPresentationKind, index: number): string {
  return `${kind}-${index}`;
}

export function buildCombatPresentationEvents(
  moment: CombatPresentationMoment | null | undefined,
  phase: CombatPresentationPhase = "player"
): CombatPresentationEvent[] {
  if (phase === "lost") {
    return [{
      id: eventId("defeat", 0),
      kind: "defeat",
      target: "scene",
      label: "Связь разорвана",
      announcement: "Поражение. Связь со звёздным отрядом разорвана."
    }];
  }

  const events: CombatPresentationEvent[] = [];
  const damage = positive(moment?.damage);
  const shieldBreak = positive(moment?.shieldBreak);
  const block = positive(moment?.blockGained);
  const heal = positive(moment?.healGained);
  const burn = positive(moment?.burnAdded);
  const weak = positive(moment?.weakAdded);

  if (damage > 0 || shieldBreak > 0) {
    const impact = damage > 0 ? damage : shieldBreak;
    const shieldDetail = shieldBreak > 0 ? `Слом щита: ${shieldBreak}` : undefined;
    events.push({
      id: eventId("attack", events.length),
      kind: "attack",
      target: "enemy",
      label: damage > 0 ? `−${damage} HP` : `−${shieldBreak} щита`,
      announcement: damage > 0 && shieldBreak > 0
        ? `Атака наносит ${damage} урона и снимает ${shieldBreak} щита.`
        : damage > 0
          ? `Атака наносит ${damage} урона.`
          : `Атака снимает ${shieldBreak} щита.`,
      value: impact,
      detail: shieldDetail ?? moment?.cardName
    });
  }
  if (weak > 0) {
    events.push({
      id: eventId("weak", events.length),
      kind: "weak",
      target: "enemy",
      label: `Слабость +${weak}`,
      announcement: `На противника наложена слабость: ${weak}.`,
      value: weak,
      detail: moment?.cardName
    });
  }
  if (burn > 0) {
    events.push({
      id: eventId("burn", events.length),
      kind: "burn",
      target: "enemy",
      label: `Горение +${burn}`,
      announcement: `На противника наложено горение: ${burn}.`,
      value: burn,
      detail: moment?.cardName
    });
  }
  if (block > 0) {
    events.push({
      id: eventId("shield", events.length),
      kind: "shield",
      target: "player",
      label: `Щит +${block}`,
      announcement: `Получен щит: ${block}.`,
      value: block,
      detail: moment?.cardName
    });
  }
  if (heal > 0) {
    events.push({
      id: eventId("heal", events.length),
      kind: "heal",
      target: "player",
      label: `HP +${heal}`,
      announcement: `Восстановлено здоровья: ${heal}.`,
      value: heal,
      detail: moment?.cardName
    });
  }

  if (phase === "won" || moment?.finisher) {
    events.push({
      id: eventId("victory", events.length),
      kind: "victory",
      target: "scene",
      label: "Разлом закрыт",
      announcement: "Победа. Разлом закрыт."
    });
  }

  return events;
}

export function announceCombatPresentation(events: readonly CombatPresentationEvent[]): string {
  return events.map((event) => event.announcement).join(" ");
}
