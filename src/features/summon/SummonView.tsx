import type { CSSProperties } from "react";
import { Info, Sparkles, Ticket } from "lucide-react";
import { CurrencyGuide } from "../../components/CurrencyGuide";
import { HeroineCard } from "../../components/HeroineCard";
import { heroines } from "../../data/gameData";
import { canAffordRoll, getDisplayedRates, ROLL_COST } from "../../game/gacha";
import type { AccountState, PullResult, Rarity } from "../../game/types";
import { ambientStars, floatingCards, floatingCardStyle, summonParticleStyle } from "../../ui/ambientEffects";
import { accentStyle, archetypeLabels, heroinePortraitSrc } from "../../ui/viewHelpers";
import "./summon.css";

const rarityLabels: Record<Rarity, string> = {
  R: "R",
  SR: "SR",
  SSR: "SSR",
  UR: "UR"
};

const rarityWeight: Record<Rarity, number> = {
  R: 0,
  SR: 1,
  SSR: 2,
  UR: 3
};

const summonRevealSteps = ["Канал открыт", "Редкость проявлена", "Контракт принят"];

export interface SummonViewProps {
  account: AccountState;
  pulls: PullResult[];
  revealId: number;
  onRoll: (count: number) => void;
  onShowRates: () => void;
}

export default function SummonView({ account, pulls, revealId, onRoll, onShowRates }: SummonViewProps) {
  const rates = getDisplayedRates(account.pity);
  const featuredPull = pulls.reduce<PullResult | undefined>(
    (best, pull) => (!best || rarityWeight[pull.rarity] > rarityWeight[best.rarity] ? pull : best),
    undefined
  );
  const finalPull = pulls[pulls.length - 1];
  const duplicateCount = pulls.filter((pull) => pull.isDuplicate).length;
  const newCount = pulls.length - duplicateCount;
  const sigilsGained = pulls.reduce((total, pull) => total + pull.memorySigils, 0);
  const collectionCount = Object.keys(account.collection).length;
  return (
    <section
      className={`summon-layout ${featuredPull ? "has-pull-result" : ""}`}
      data-summon-view="standard"
      data-summon-ready={canAffordRoll(account, 1)}
      data-pity={account.pity}
      data-ten-counter={account.tenCounter}
      data-tickets={account.tickets}
      data-crystals={account.crystals}
      data-result-count={pulls.length}
      data-featured-rarity={featuredPull?.rarity ?? ""}
      data-reveal-id={revealId}
      data-history-count={account.pullHistory.length}
    >
      <div className="banner-panel" data-rates-disclosed="true">
        <div className="summon-aura" aria-hidden>
          {ambientStars.slice(0, 10).map((star) => (
            <span key={star} style={summonParticleStyle(star)} />
          ))}
        </div>
        <div className="summon-cinematic-stage" data-summon-chamber-asset="starlit-covenant-summon-chamber-codex.png" aria-hidden>
          <div className="summon-contract-orbit" />
          {floatingCards.map((card) => (
            <span key={card} style={floatingCardStyle(card)} />
          ))}
        </div>
        <p className="eyebrow">Стандартный контракт</p>
        <h2>Звездный контракт</h2>
        <p>
          Гарант {account.pity}/90, SR-гарантия через {Math.max(1, 10 - account.tenCounter)} роллов.
        </p>
        <div className="rate-grid">
          {(Object.keys(rates) as Rarity[]).map((rarity) => (
            <div key={rarity} className={`rate-card ${rarity}`}>
              <span>{rarityLabels[rarity]}</span>
              <strong>{Math.round(rates[rarity] * 1000) / 10}%</strong>
            </div>
          ))}
        </div>
        <div className="summon-actions">
          <button className="primary-action" data-summon-roll="1" disabled={!canAffordRoll(account, 1)} onClick={() => onRoll(1)} type="button">
            <Sparkles size={18} aria-hidden />
            1 призыв
          </button>
          <button className="secondary-action" data-summon-roll="10" disabled={!canAffordRoll(account, 10)} onClick={() => onRoll(10)} type="button">
            <Ticket size={18} aria-hidden />
            10 призывов
          </button>
        </div>
        <button className="ghost-action rates-button" data-summon-rates-button="true" onClick={onShowRates} type="button">
          <Info size={18} aria-hidden />
          Шансы, гарант и история
        </button>
        <p className="fine-print">
          Стоимость: билет или {ROLL_COST} кристаллов. Шансы, гарант и история раскрыты до призыва.
        </p>
        <CurrencyGuide />
      </div>

      <div className={`pull-results ${featuredPull ? "showcase-result" : ""}`}>
        {featuredPull ? (
          <>
            <SummonResultShowcase pull={featuredPull} pulls={pulls} revealId={revealId} collectionCount={collectionCount} />
            <div className="summon-result-summary" data-summon-summary="true">
              <span>
                Результатов <strong>{pulls.length}</strong>
              </span>
              <span>
                Новые <strong>{newCount}</strong>
              </span>
              <span>
                Дубликаты <strong>{duplicateCount}</strong>
              </span>
              <span>
                Сигилы <strong>+{sigilsGained}</strong>
              </span>
              <span>
                Коллекция <strong>{collectionCount}/12</strong>
              </span>
              <span>
                Гарант <strong>{pulls[0]?.pityBefore ?? account.pity} {"->"} {finalPull?.pityAfter ?? account.pity}</strong>
              </span>
            </div>
          </>
        ) : pulls.length === 0 ? (
          <div className="empty-state">
            <Sparkles size={24} aria-hidden />
            <strong>История призыва появится здесь</strong>
          </div>
        ) : (
          pulls.map((pull, index) => {
            const heroine = heroines.find((entry) => entry.id === pull.heroineId)!;
            return (
              <HeroineCard
                key={`${pull.heroineId}-${index}-${pull.pityBefore}`}
                heroine={heroine}
                owned={true}
                copies={pull.isDuplicate ? undefined : 1}
                footer={pull.isDuplicate ? `Дубликат: +${pull.memorySigils} сигилов` : "Новый контракт"}
              />
            );
          })
        )}
      </div>
    </section>
  );
}

function SummonResultShowcase({
  pull,
  pulls,
  revealId,
  collectionCount
}: {
  pull: PullResult;
  pulls: PullResult[];
  revealId: number;
  collectionCount: number;
}) {
  const heroine = heroines.find((entry) => entry.id === pull.heroineId)!;
  return (
    <article
      className={`summon-result-showcase ${pull.rarity}`}
      style={accentStyle(heroine.accent)}
      data-summon-result="true"
      data-heroine-id={pull.heroineId}
      data-rarity={pull.rarity}
      data-duplicate={pull.isDuplicate}
      data-memory-sigils={pull.memorySigils}
      data-pity-before={pull.pityBefore}
      data-pity-after={pull.pityAfter}
      data-reveal-id={revealId}
      data-result-count={pulls.length}
      data-collection-count={collectionCount}
    >
      <div className="summon-result-art">
        <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
        <span className="summon-result-aura" aria-hidden />
      </div>
      <div className="summon-result-copy">
        <div className="summon-reveal-steps" aria-label="Этапы призыва">
          {summonRevealSteps.map((step, index) => (
            <span key={step} style={{ "--delay": `${index * 0.18}s` } as CSSProperties}>
              {step}
            </span>
          ))}
        </div>
        <p className="eyebrow">{pull.rarity} контракт</p>
        <h2>{heroine.name}</h2>
        <strong>{heroine.title}</strong>
        <p>
          {heroine.role} / {archetypeLabels[heroine.archetype]}. {pull.isDuplicate ? `Дубликат превращен в ${pull.memorySigils} сигилов.` : "Новая героиня вступает в отряд."}
        </p>
        <div className="summon-result-tags">
          <span>{pull.rarity}</span>
          <span>{pull.isDuplicate ? `+${pull.memorySigils} сигилов` : "Новый контракт"}</span>
          <span>
            Гарант {pull.pityBefore} {"->"} {pull.pityAfter}
          </span>
        </div>
        <div className="summon-result-reveal">
          <div className="summon-rank-seal">{pull.rarity}</div>
          <div className="summon-reveal-grid">
            <span>
              Контракт <strong>{pull.isDuplicate ? "усилен" : "разблокирован"}</strong>
            </span>
            <span>
              Архетип <strong>{archetypeLabels[heroine.archetype]}</strong>
            </span>
            <span>
              Роль <strong>{heroine.role}</strong>
            </span>
          </div>
        </div>
        <div className="summon-reveal-ledger" data-summon-ledger="true" data-summon-ledger-count={pulls.length}>
          {pulls.map((entry, index) => {
            const entryHeroine = heroines.find((item) => item.id === entry.heroineId)!;
            return (
              <div
                className={`summon-ledger-entry ${entry.rarity}`}
                key={`${entry.heroineId}-${index}-${entry.pityBefore}`}
                data-ledger-index={index + 1}
                data-ledger-rarity={entry.rarity}
                data-ledger-duplicate={entry.isDuplicate}
              >
                <img src={heroinePortraitSrc(entryHeroine.id)} alt="" loading="lazy" />
                <span>#{index + 1}</span>
                <strong>{entryHeroine.name}</strong>
                <small>{entry.isDuplicate ? `+${entry.memorySigils} сигилов` : "Новая"}</small>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}
