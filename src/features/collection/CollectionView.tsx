import { useMemo } from "react";
import { Minus, Plus } from "lucide-react";
import { HeroineCard } from "../../components/HeroineCard";
import { Meter } from "../../components/Meter";
import { cards, heroines, rarityOrder } from "../../data/gameData";
import { analyzeDeck } from "../../game/deckAnalysis";
import {
  canAddCardToDeck,
  canRemoveCardFromDeck,
  canUpgradeHero,
  DECK_MAX_SIZE,
  DECK_MIN_SIZE,
  heroUpgradeCost
} from "../../game/progression";
import type { AccountState, CardDefinition } from "../../game/types";
import { assetPath } from "../../ui/assets";
import { accentStyle, cardArtSrc, cardTypeLabels, heroinePortraitSrc } from "../../ui/viewHelpers";
import "./collection.css";

export interface CollectionViewProps {
  account: AccountState;
  onUpgradeHero: (heroineId: string) => void;
  onAddDeckCard: (cardId: string) => void;
  onRemoveDeckCard: (cardId: string) => void;
}

export default function CollectionView({
  account,
  onUpgradeHero,
  onAddDeckCard,
  onRemoveDeckCard
}: CollectionViewProps) {
  const owned = useMemo(() => new Set(Object.keys(account.collection)), [account.collection]);
  return (
    <section className="collection-layout">
      <div className="collection-grid">
        {heroines.map((heroine) => {
          const entry = account.collection[heroine.id];
          const cost = entry ? heroUpgradeCost(entry.level) : null;
          return (
            <HeroineCard
              key={heroine.id}
              heroine={heroine}
              owned={owned.has(heroine.id)}
              copies={entry?.copies}
              footer={entry ? `Ур. ${entry.level} / доверие ${entry.trust}` : "Контракт не найден"}
              action={
                entry
                  ? {
                      label: entry.level >= 10 ? "Макс." : `Улучшить: ${cost?.stella} стеллы${cost?.memorySigils ? `, ${cost.memorySigils} сигилов` : ""}`,
                      disabled: !canUpgradeHero(account, heroine.id),
                      onClick: () => onUpgradeHero(heroine.id)
                    }
                  : undefined
              }
            />
          );
        })}
      </div>
      <CharacterTrustShowcase account={account} />
      <DeckBuilder account={account} onAddDeckCard={onAddDeckCard} onRemoveDeckCard={onRemoveDeckCard} />
    </section>
  );
}

function CharacterTrustShowcase({ account }: { account: AccountState }) {
  const featured = ["yuna", "karen", "mira", "vesta"]
    .map((heroineId) => heroines.find((heroine) => heroine.id === heroineId))
    .filter((heroine): heroine is (typeof heroines)[number] => Boolean(heroine));
  return (
    <div className="character-trust-showcase" aria-label="Отряд и доверие">
      <div className="trust-copy">
        <p className="eyebrow">Отряд и доверие</p>
        <h2>Доверие открывает сцены</h2>
        <p>Персонажи реагируют на выборы, победы и видимую косметику без боевой силы.</p>
        <div className="trust-proof-grid">
          <span>
            +1 доверие <strong>после боя</strong>
          </span>
          <span>
            Новая сцена <strong>открыта</strong>
          </span>
          <span>
            Образ <strong>виден в VN</strong>
          </span>
        </div>
      </div>
      <div className="trust-hero-stage">
        <img src={heroinePortraitSrc("karen")} alt="" loading="lazy" />
        <div>
          <p className="eyebrow">Карен Орт</p>
          <strong>«Я держу линию, пока вы возвращаете имена.»</strong>
          <span>Доверие {account.collection.karen?.trust ?? 1} / новая реплика</span>
        </div>
      </div>
      <div className="trust-roster-strip">
        {featured.map((heroine) => {
          const entry = account.collection[heroine.id];
          return (
            <article key={heroine.id} style={accentStyle(heroine.accent)}>
              <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
              <div>
                <span className={`card-rarity ${heroine.rarity}`}>{heroine.rarity}</span>
                <strong>{heroine.name}</strong>
                <small>{heroine.role} / доверие {entry?.trust ?? 1}</small>
              </div>
            </article>
          );
        })}
      </div>
      <div className="trust-cosmetic-proof">
        <div>
          <img src={heroinePortraitSrc("iris")} alt="" loading="lazy" />
          <span>базовый образ</span>
        </div>
        <div className="supporter">
          <img src={assetPath("assets/generated/starlit-covenant-key-art-codex.png")} alt="" loading="lazy" />
          <span>регалия поддержки</span>
        </div>
      </div>
    </div>
  );
}

function DeckBuilder({
  account,
  onAddDeckCard,
  onRemoveDeckCard
}: {
  account: AccountState;
  onAddDeckCard: (cardId: string) => void;
  onRemoveDeckCard: (cardId: string) => void;
}) {
  const deckTotal = account.deck.reduce((sum, entry) => sum + entry.count, 0);
  const analysis = useMemo(() => analyzeDeck(account.deck), [account.deck]);
  const libraryCards = useMemo(
    () =>
      cards
        .filter((card) => (account.cardInventory[card.id] ?? 0) > 0)
        .sort((a, b) => rarityOrder[b.rarity] - rarityOrder[a.rarity] || a.cost - b.cost || a.name.localeCompare(b.name)),
    [account.cardInventory]
  );
  const showcaseCards = useMemo(
    () =>
      account.deck
        .map((entry) => cards.find((card) => card.id === entry.cardId))
        .filter(Boolean)
        .slice(0, 5) as CardDefinition[],
    [account.deck]
  );

  return (
    <div className="deck-panel">
      <div className="deck-builder-header">
        <div>
          <p className="eyebrow">Сборка колоды</p>
          <h2>{deckTotal} карт</h2>
        </div>
        <div className="deck-limits">
          <span>Мин. {DECK_MIN_SIZE}</span>
          <span>Макс. {DECK_MAX_SIZE}</span>
        </div>
      </div>
      <Meter value={deckTotal} max={DECK_MAX_SIZE} tone="ally" />
      <DeckSynergyPanel analysis={analysis} />
      <DeckStoreShowcase analysis={analysis} cards={showcaseCards} deckTotal={deckTotal} />
      <p className="fine-print">
        Карты из наград попадают в библиотеку. До лимита они автоматически добавляются в колоду, но состав можно править вручную.
      </p>
      <div className="deck-list">
        {libraryCards.map((card) => {
          const ownedCount = account.cardInventory[card.id] ?? 0;
          const deckCount = account.deck.find((entry) => entry.cardId === card.id)?.count ?? 0;
          const canAdd = canAddCardToDeck(account, card.id);
          const canRemove = canRemoveCardFromDeck(account, card.id);
          return (
            <div key={card.id} className="deck-builder-row">
              <div className="deck-card-main">
                <img className="deck-row-art" src={cardArtSrc(card)} alt="" loading="lazy" />
                <span className={`card-rarity ${card.rarity}`}>{card.rarity}</span>
                <div>
                  <strong>{card.name}</strong>
                  <small>
                    {cardTypeLabels[card.type]} / {card.cost} энергии
                  </small>
                </div>
              </div>
              <p>{card.text}</p>
              <div className="deck-card-controls">
                <span>{deckCount}/{ownedCount}</span>
                <button
                  className="icon-button"
                  disabled={!canRemove}
                  onClick={() => onRemoveDeckCard(card.id)}
                  title={`Убрать ${card.name}`}
                  type="button"
                >
                  <Minus size={16} aria-hidden />
                </button>
                <button
                  className="icon-button"
                  disabled={!canAdd}
                  onClick={() => onAddDeckCard(card.id)}
                  title={`Добавить ${card.name}`}
                  type="button"
                >
                  <Plus size={16} aria-hidden />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DeckStoreShowcase({
  analysis,
  cards: showcaseCards,
  deckTotal
}: {
  analysis: ReturnType<typeof analyzeDeck>;
  cards: CardDefinition[];
  deckTotal: number;
}) {
  return (
    <div className="deck-store-showcase">
      <div className="deck-store-copy">
        <p className="eyebrow">Сборка колоды</p>
        <h2>Собери цепочку для слома фазы</h2>
        <p>{analysis.subtitle}</p>
        <div className="deck-store-route">
          {analysis.comboSteps.slice(0, 3).map((step, index) => (
            <span key={`${step}-${index}`}>{index + 1}. {step}</span>
          ))}
        </div>
      </div>
      <div className="deck-store-cards">
        {showcaseCards.map((card) => (
          <article key={card.id} className={`deck-store-card ${card.rarity}`}>
            <span className="card-rarity">{card.rarity}</span>
            <strong>{card.name}</strong>
            <small>{cardTypeLabels[card.type]} / {card.cost} энергии</small>
            <p>{card.text}</p>
          </article>
        ))}
      </div>
      <div className="deck-store-stats">
        <span>
          Размер <strong>{deckTotal}/{DECK_MAX_SIZE}</strong>
        </span>
        {analysis.metrics.slice(0, 3).map((metric) => (
          <span key={metric.label}>{metric.label} <strong>{metric.value}</strong></span>
        ))}
      </div>
    </div>
  );
}

function DeckSynergyPanel({ analysis }: { analysis: ReturnType<typeof analyzeDeck> }) {
  return (
    <div className="deck-synergy-panel">
      <div>
        <p className="eyebrow">Архетип</p>
        <h3>{analysis.title}</h3>
        <p>{analysis.subtitle}</p>
      </div>
      <div className="deck-combo-steps" aria-label="Маршрут комбо">
        {analysis.comboSteps.map((step, index) => (
          <span key={`${step}-${index}`}>{step}</span>
        ))}
      </div>
      <div className="deck-metric-grid">
        {analysis.metrics.map((metric) => (
          <span key={metric.label} className={metric.status}>
            {metric.label}
            <strong>{metric.value}</strong>
          </span>
        ))}
      </div>
      <div className="deck-synergy-notes">
        {analysis.strengths.slice(0, 2).map((note) => (
          <span key={note} className="good">{note}</span>
        ))}
        {analysis.warnings.slice(0, 2).map((note) => (
          <span key={note} className="warn">{note}</span>
        ))}
      </div>
    </div>
  );
}
