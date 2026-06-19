import { BookOpen, Coins, Gem, Layers, Sparkles, Ticket, Trophy, type LucideIcon } from "lucide-react";
import { nextLevelExp } from "../game/progression";
import type { AccountState, AppLanguage } from "../game/types";

const headerCopy: Record<
  AppLanguage,
  {
    eyebrow: string;
    title: string;
    resourcesAria: string;
    level: string;
    stella: string;
    crystals: string;
    tickets: string;
    sigils: string;
    heroines: string;
    deck: string;
  }
> = {
  ru: {
    eyebrow: "Обсерватория Астреи",
    title: "Пустая Звезда пробудилась",
    resourcesAria: "Ресурсы аккаунта",
    level: "Уровень",
    stella: "Стеллы",
    crystals: "Кристаллы",
    tickets: "Билеты",
    sigils: "Сигилы",
    heroines: "Героини",
    deck: "Колода"
  },
  en: {
    eyebrow: "Astrea Observatory",
    title: "The Empty Star awakens",
    resourcesAria: "Account resources",
    level: "Level",
    stella: "Stella",
    crystals: "Crystals",
    tickets: "Tickets",
    sigils: "Sigils",
    heroines: "Heroines",
    deck: "Deck"
  }
};

export function Header({
  account,
  ownedCount,
  deckSize,
  language
}: {
  account: AccountState;
  ownedCount: number;
  deckSize: number;
  language: AppLanguage;
}) {
  const copy = headerCopy[language];

  return (
    <header className="top-bar">
      <div>
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
      </div>
      <div className="resource-strip" aria-label={copy.resourcesAria}>
        <Resource icon={Trophy} label={copy.level} value={`${account.accountLevel} (${account.accountExp}/${nextLevelExp(account.accountLevel)})`} />
        <Resource icon={Coins} label={copy.stella} value={account.stella} />
        <Resource icon={Gem} label={copy.crystals} value={account.crystals} />
        <Resource icon={Ticket} label={copy.tickets} value={account.tickets} />
        <Resource icon={Sparkles} label={copy.sigils} value={account.memorySigils} />
        <Resource icon={BookOpen} label={copy.heroines} value={`${ownedCount}/12`} />
        <Resource icon={Layers} label={copy.deck} value={deckSize} />
      </div>
    </header>
  );
}

function Resource({
  icon: Icon,
  label,
  value
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
}) {
  return (
    <div className="resource-pill">
      <Icon size={16} aria-hidden />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
